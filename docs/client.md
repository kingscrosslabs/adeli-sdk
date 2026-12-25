# Client and request semantics

`@adeli/sdk` supports Node.js 22+ and the server runtimes listed in the [README](../README.md); it throws in browsers. Construct `Adeli` only in a caller-invoked server function; module import does not read environment variables or make requests.

```ts
import { Adeli } from '@adeli/sdk';
const client = new Adeli({ apiKey: process.env.ADELI_API_KEY });
```

`apiKey` wins over `ADELI_API_KEY`. `baseURL` is an origin (not an origin plus `/api/v1`); production origins must use HTTPS, while HTTP is reserved for explicit local development. `timeoutMs` is a total local deadline and `maxRetries` is opt-in. Timer values must be positive, finite, and no greater than `2_147_483_647` milliseconds (about 24.8 days); larger values are rejected before a request rather than being clamped by Node. The default retry count is zero. With opt-in retries, audited safe reads, and profile and publication creation with a stable idempotency key, qualify. Daily quota exhaustion, permission/billing/semantic conflicts, and other known non-transient failures are never retried. `listPosts` is conservatively excluded because an X read can be billed; `getXUsage` is a safe read of Adeli's stored usage ledger and does not call X itself, so it is eligible for the ordinary transient-read policy.

### Agent sign-up without a key

The agent sign-up calls are static methods on `Adeli` because none of them uses an API key. `Adeli.createAgentSignup` sends no `Authorization` header. `Adeli.getAgentSignup`, `Adeli.updateAgentSignup` and `Adeli.collectAgentSignupApiKey` take `{ signupId, signupToken }` and send `Authorization: Bearer <signupToken>` (operation metadata `auth: 'signup-token'`); a missing, blank or malformed token is a `ConfigurationError` before any request, and the token is redacted from error messages, codes and details exactly like an API key. All of them take the same client options except `apiKey` (an `ADELI_API_KEY` in the environment is ignored), plus `signal` and `timeoutMs` for the call, and return the usual `{ data, status, headers }`. Only `getAgentSignup` is a safe read that `maxRetries` can retry; creating a sign-up, setting its email and collecting its key are never retried.

`Adeli.createAgentSignup` returns no API key and no client. `Adeli.collectAgentSignupApiKey` returns a union: 202 `{ status: 'pending', claim, pollIntervalSeconds }` until a person claims the sign-up, then 200 `{ status: 'claimed', apiKey, organizationId, profileId, limits, nextSteps }` once. `Adeli.waitForAgentSignupApiKey` loops over it: it sleeps the larger of `pollIntervalSeconds` and `Retry-After` after a 202, waits `Retry-After` (or `details.retryAfterSeconds`) after a 429 `slow_down`, rethrows every other error (including 410 `claim_expired` and 409 `api_key_already_issued`), rejects with `TimeoutError` when the next poll would pass `maxWaitMs` (default 15 minutes) and with `CancellationError` when `signal` aborts, and resolves with the 200 response plus a `client` built from the same options and the new key.

### Rotating keys with a resolver

`apiKey` also accepts a function, typed `ApiKeyResolver` (`() => string | Promise<string>`), for keys that come from a secret store or rotate:

```ts
import { Adeli, type ApiKeyResolver } from '@adeli/sdk';
const apiKey: ApiKeyResolver = async () => (await secrets.get('adeli-api-key')).value;
const client = new Adeli({ apiKey });
```

The SDK calls the resolver before every request attempt, retries included, and never caches the result, so a rotated key is used on the next attempt. Cache inside the resolver if your secret store is slow or rate-limited. A static string is validated when the client is constructed; a resolver is not called then, and each value it returns is validated before it is sent. An empty or blank string, a non-string, or a value that isn't a valid HTTP header throws `ConfigurationError` without echoing the value. A resolver that throws or rejects surfaces as `ConfigurationError` with the original error as `cause`. Neither is retried. The resolver runs inside the request's `timeoutMs` deadline and honours its `signal`. The value sent on an attempt is redacted from that attempt's error messages and details, and neither the resolver nor a key appears in a serialized client.

## Runtimes

The root entry needs only `fetch` and loads no Node builtin at import, so it runs on Node.js 22+, Vercel functions, and Cloudflare Workers. In a Worker without `nodejs_compat`, pass `apiKey` explicitly. The subpaths have narrower requirements:

- `@adeli/sdk/helpers`: `verifyWebhookSignature` uses `node:crypto`, available on Node.js and on Workers with `nodejs_compat`. On Vercel, serve webhook routes from the default Node.js runtime, not `runtime = 'edge'`.
- `@adeli/sdk/uploads`: `fileFromPath` and `blobFromPath` read a local file and work on Node.js only; they load `node:fs` when called, not at import. Passing any other `Blob` or `File` as post media works everywhere.

## Requests and responses

Resource methods use named `{ path, query, body }` arguments. Paths and query values are encoded by the transport. The SDK preserves the wire body: provider-specific casing such as `contentType` and `content_type`, `null`, privacy/visibility, warnings, and partial records remain unchanged. Every successful call returns `{ data, status, headers }`; `202`, `207`, and `204` are valid success statuses (`204` has `data: undefined`). Collection `status: partial` is still a successful response and contains usable records plus per-account errors.

Most operations require a profile or connected account scope. Organization-wide account listing is distinct from profile-scoped listing. Permissions/capabilities can be partial or nullable; inspect `missingPermissions`, `missingResources`, `capabilities`, and reconnect guidance rather than assuming a connected account can perform every operation. Public connection starts the typed flow but does not replace Facebook or Meta Ads Page selection or WhatsApp dashboard Embedded Signup. `client.ads` operations take a Meta Ads account (`platform: 'meta_ads'`), which is connected separately from the profile's Facebook account; a Facebook `accountId` returns `account_not_found`.

## Polling and comment iteration

Polling helpers are explicit bounded workflows: pass both a positive `intervalMs` and positive total `timeoutMs` (each no greater than `2_147_483_647` milliseconds), and optionally an `AbortSignal`. `waitForConnection`, `waitForInstagramPost`, `waitForTikTokPost`, `waitForFacebookPost`, `waitForYouTubeVideo`, and `waitForPublication` return the terminal API response, including provider failure states; they throw only for local timeout, cancellation, or an unfamiliar provider status. Facebook video `READY`/`ERROR` is separate from a connection's `pending_page_selection` dashboard handoff.

```ts
import { waitForYouTubeVideo } from '@adeli/sdk/helpers';

const status = await waitForYouTubeVideo(
  client,
  { query: { accountId, videoId } },
  { intervalMs: 2_000, timeoutMs: 300_000, signal },
);
if (status.data.status === 'failed') throw new Error(status.data.failureReason ?? 'YouTube processing failed');
```

`iterateCommentPages` and `iterateComments` support TikTok and YouTube only. They accept `maxPages` (default `100`, always finite), optional total `timeoutMs` no greater than `2_147_483_647` milliseconds, and optional `signal`; they stop on no cursor, an empty/repeated cursor, or the page limit.

```ts
import { iterateCommentPages } from '@adeli/sdk/helpers';

for await (const page of iterateCommentPages(
  client,
  { query: { platform: 'youtube', accountId } },
  { maxPages: 100, timeoutMs: 60_000, signal },
)) {
  for (const comment of page.data.comments) console.log(comment.id);
  // page.data.complete/syncedAt describe cache freshness, not pagination.
}
```

The iterator pins the first authoritative `postId` when the initial query omitted one and preserves page cache metadata such as `complete`/`syncedAt`; that metadata describes freshness/completeness of the returned page, not whether `nextCursor` exists.

`iterateConversationPages` and `iterateConversation` read one direct-message conversation: `accountId` and a message's `conversationKey` are required, and `limit` (1–100, default 50) and a starting `cursor` are optional. Pages come newest first, following `nextCursor` toward older messages; within a page messages are oldest first, as the API returns them, while `iterateConversation` yields each message newest first. They take the same `maxPages`, `timeoutMs`, and `signal` options and stop on a null, empty, or repeated cursor, or the page limit. A page whose messages belong to another account or conversation throws `MalformedResponseError`.

```ts
import { iterateConversation } from '@adeli/sdk/helpers';

const recent = [];
for await (const message of iterateConversation(client, { query: { accountId, conversationKey } }, { maxPages: 2 })) recent.push(message);
```

## Deadlines, cancellation, and errors

Pass an `AbortSignal` and/or per-call `timeoutMs` in the second argument. Cancellation stops this client request; it cannot undo work already accepted by Adeli. Polling helpers have a separate total deadline and never fetch a returned OAuth/status URL directly. Treat an aborted write as an ambiguous remote outcome and inspect the provider before resubmitting.

Catch `AdeliApiError` for an HTTP/API response. Its `status`, `code`, `details`, and `headers` are preserved; subclasses include `AuthenticationError`, `ValidationError`, `PermissionRequiredError`, and `RateLimitError`. `ConfigurationError`, `NetworkError`, `TimeoutError`, `CancellationError`, and `MalformedResponseError` represent local/client failures. Do not log API keys, OAuth URLs, media, message bodies, or provider payloads by default.

Error `details` remain `unknown`: validation arrays and provider-specific objects are not interchangeable. Use the exported `isPermissionRequiredDetails(error.details)` guard before reading known permission fields. It accepts sparse reconnect guidance, validates known fields, and leaves unknown extensions untouched. A false result does not invalidate the API error. Even recognized `reconnect.href` values are advisory data, not URLs the SDK will automatically fetch; restart authorization through the typed connection methods with explicit scope.

## Scope and safety

Profile and publication creation, and `messages.sendMessage` and `messages.sendInstagramMessage`, accept an optional idempotency key. A send with a key answers `200` with the first response when repeated with the same body, and is still never retried automatically. Ad-account and campaign creation require keys and do not auto-retry. `createPost` has no idempotency guarantee; use `createPublication` with a key when a publish must be safe to repeat. The X usage response is a stored Adeli ledger: `totalCostMicros` and each `operations[].costMicros` are millionths of a US dollar. Preserve these integer values precisely; the SDK does not implicitly convert or round them to dollars. Actual X post/analytics provider calls can incur charges; Ads and destructive calls require separate approval and cleanup planning. The SDK does not claim to enforce every evolving provider-side semantic rule; the API remains authoritative.

## Ads on Meta and TikTok

`client.ads` serves Meta Ads, TikTok Ads and LinkedIn Ads. Pass the ads connection's `accountId` (a Meta Ads, `tiktok_ads` or `linkedin_ads` account); with only `profileId`, a profile holding more than one network answers `400 ambiguous_account` unless the query also names `platform`. Each response reports its `platform`. TikTok advertiser ids are digits only, and TikTok ad groups arrive under the tree's `adSets`. `createCampaign` takes a Meta body (with `objective`: a full campaign with budget, schedule, bid, targeting and a new image, video or carousel creative, or a boosted Page or Instagram post, optionally inside an existing campaign or ad set, and `validateOnly: true` for a dry run; without `objective`: a Page-post boost) or the TikTok body (video creative, targeting, identity); every Meta object is created paused, TikTok objects are created disabled, and `setAdStatus` needs `level` for TikTok. On Meta, `updateAdGroup` changes an ad set's name, budget, bid, dates or targeting, `updateCampaign` a campaign's name, CBO budget, bid strategy or spend cap, `deleteAdGroup` and `deleteAd` delete one ad set or ad, `listAdTargeting` searches interests, behaviors, demographics, locations and languages, `estimateAdReach` sizes an audience, `listAdInstagramAccounts` lists the Instagram accounts an ad can run as, `listAdPixels` lists an ad account's pixels (datasets) with `lastFiredTime`, `createAdPixel` creates one, `sendAdEvents` forwards 1–1,000 Conversions API events to a pixel (hashed-class `userData` keys such as `em` and `ph` must already be lowercase SHA-256 hex; pass `testEventCode` to see them in Events Manager's Test Events), `listAdPages` lists the Facebook Pages the user can advertise as (pass one as `pageId` to `createCampaign`, which also takes `urlTags` and an EU `dsa` declaration), `updateAd` renames an ad or changes its copy, creative or URL tags (a creative change needs `confirmReview: true` because Meta reviews the ad again), `copyAd` duplicates an ad, paused, with an `idempotencyKey`, `getAdTree` reports budgets and each ad's creative (`includeVideoUrls: 'true'` adds playable video URLs), and `getAdInsights` takes `breakdown`, `attributionWindows` and `resultActionType` and returns actions, values, ROAS and cost per result. `listAdIdentities` and `createAdIdentity` are TikTok-only; Meta-only operations on a TikTok account, and the reverse, answer `400 unsupported_for_platform`. On LinkedIn, `campaigns` are campaign groups, `adSets` are campaigns and `ads` are creatives; `createCampaign` takes the LinkedIn body (a `postUrn` by the ad account's Page, goal, budget, targeting URNs, `politicalIntent: 'NOT_POLITICAL'`) and creates every object as a draft; `setAdStatus` needs `level`, and activating the campaign group activates its campaign and ad; `getAdInsights` takes a professional-demographic `breakdown`; `updateAdGroup` and `listAdTargeting` work for LinkedIn too. A member whose role on the ad account is Viewer gets `403 ad_account_read_only` on writes.

## Publish to several accounts

`client.publications.createPublication` publishes one post to up to 20 connected accounts. Shared `content` and `media` go to every target in `platforms`. A target's own `content`, `media`, and `options` (that platform's `createPost` fields, such as TikTok's `music_usage_confirmed` or YouTube's `privacy_status`) override them. Adeli validates every target as `createPost` would before anything is written, so one invalid target rejects the whole request with `400`. The `202` response is the publication, which then publishes in the background.

```ts
import { waitForPublication } from '@adeli/sdk/helpers';
import { fileFromPath } from '@adeli/sdk/uploads';

const created = await client.publications.createPublication({ body: {
  content: 'Launch day',
  media: [await fileFromPath('./launch.mp4', { contentType: 'video/mp4' })],
  platforms: [
    { platform: 'instagram', accountId: instagramId, kind: 'reel' },
    { platform: 'tiktok', accountId: tiktokId, options: { music_usage_confirmed: true } },
    { platform: 'youtube', accountId: youtubeId, options: { privacy_status: 'private', made_for_kids: false } },
  ],
} }, { idempotencyKey: launchId });

const done = await waitForPublication(
  client,
  { path: { publicationId: created.data.id } },
  { intervalMs: 3_000, timeoutMs: 600_000, onProgress: (p) => console.log(p.progress) },
);
if (done.data.status !== 'published') await client.publications.retryPublication({ path: { publicationId: done.data.id } });
```

A publication is `queued` or `processing` until it is `published` (every target succeeded), `partial`, or `failed`. `waitForPublication` returns that terminal response rather than throwing, and calls `onProgress` with every snapshot. Each target reports its own `status`, `attempts`, `result` (that platform's `createPost` response), and `error`. A target in `outcome_unknown` may already be live, so `retryPublication` never re-runs it. `retryPublication` re-runs only `failed` targets and answers `409` while the publication is running or when nothing failed. Stopping a wait does not stop the publication.

A shared `Blob`/`File` is uploaded once, with `createMediaUploads({ platforms })` naming every platform that uses it. A file in a target's own `media` or `options` is uploaded for that platform only. With an `idempotencyKey`, the same key and body return the original publication with `200`, and a different body answers `409 idempotency_conflict`. Files are uploaded again on every call, so a repeated file-backed create produces a different body. To repeat one safely, stage the files yourself with `createMediaUploads` and pass their `upload_id`s.

### Scheduling and drafts

```ts
const scheduled = await client.publications.createPublication({ body: {
  content: 'Launch day',
  platforms: [{ platform: 'instagram', accountId: instagramId, media: [{ upload_id: stagedImageId }] }],
  scheduledFor: '2026-11-13T07:30:00-05:00',
  timeZone: 'America/New_York',
} });

const upcoming = await client.publications.listPublications({ query: { status: 'scheduled', profileId } });
await client.publications.updatePublication({ path: { publicationId: scheduled.data.id }, body: { scheduledFor: '2026-11-14T08:00:00-05:00' } });
await client.publications.publishPublication({ path: { publicationId: scheduled.data.id } });
```

`listPosts` returns one page: 25 posts by default, up to 100 with `limit`, newest first, with `nextCursor` (null when there are no more). Pass it back as `cursor` with the same filters and `limit`, or let `iteratePosts` (posts, deduplicated by `id`) or `iteratePostPages` (whole responses, with any partial `errors`) from `@adeli/sdk/helpers` follow it within `maxPages`. Each X post read is billed, so bound an X listing.

`analytics.getInstagramPostInsights` returns per-post Instagram insights from Adeli's store: up to 50 posts by `postIds` (the `providerId` from `listPosts`), or the newest `limit` within `since`/`until`, with `nextUntil` for older ones. Reels add watch time in milliseconds and seconds. A post not read yet has `fetchedAt: null` and `pending` warnings; when `sync.status` is `pending` or `refreshing`, read again later rather than in a loop.

With `scheduledFor` (ISO 8601 with an offset, one minute to 365 days ahead) a publication is stored as `scheduled` and answered with `201`; Adeli publishes it within about a minute of that time. `draft: true` stores it as a `draft` instead. `listPublications` lists a profile's publications, soonest first for `status: 'scheduled'`, with `nextCursor` for the next page. `updatePublication` reschedules (a draft becomes scheduled) or replaces the post, `publishPublication` starts it now, and `cancelPublication` cancels it (`canceled`); all three answer `409` once it has started. None of them is retried automatically. Staged media is kept until the publication is published or canceled; `{ url }` media is fetched at publish time. `listPosts` lists each scheduled post first, on its first page, with `status: 'scheduled'` and `scheduledFor`. `waitForPublication` keeps waiting through `scheduled` and `draft`, and stops on `canceled`.

## Direct media uploads

Pass `Blob`/`File` values in media fields (including Instagram/Facebook media, TikTok video/photos, YouTube video/thumbnail, X media/thread parts, and Bluesky images/video). The posts resource resolves the profile when necessary, calls `createMediaUploads`, PUTs each raw body to its presigned S3 URL with the returned headers unchanged, and sends only staged references to Adeli. Uploads use concurrency three by default; set `concurrency`, `onProgress`, `signal`, or `timeoutMs` in the method options. Presigned PUTs are idempotent and honor the client's bounded retry count; post publication itself is never retried automatically.

A file-backed Instagram `createPost` returns a `202` job response. Call `client.posts.getInstagramPostStatus(...)` directly or use bounded `waitForInstagramPost(...)`. Its terminal states are `published`, `failed`, and `outcome_unknown`; the last state is intentionally not retried because Meta may already have accepted the final publish write.

Use `client.posts.createMediaUploads(...)` directly when another process manages the PUTs. Name one `platform`, or several `platforms` to upload a file once for a publication to all of them; each file must fit every listed platform's limits. API keys are sent only to Adeli and never to signed S3 URLs.
