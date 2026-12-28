# @adeli/sdk

## 0.20.0

### Minor Changes

- 5cba990: Choose a Facebook account's Page from your own app: `accounts.listFacebookPages({ path })` lists the Pages the login can connect (no Page tokens), and `accounts.selectFacebookPage({ path, body: { pageId } })` binds one, after which the account and its connect session become `connected`. While a Facebook session waits for a Page, `getConnection` now returns the pending `accountId` with status `processing`.

## 0.19.1

### Patch Changes

- 3df41ab: Threads is now available on the production API: `startConnection` with `platform: 'threads'`, publishing, `listPosts`, deleting posts, `refreshAccounts`, and `analytics.getThreadsAccountInsights` and `analytics.getThreadsPostInsights`. No code changes; the README platform matrix and `docs/availability.md` mark it as production.

## 0.19.0

### Minor Changes

- f6b64d0: Meta's creative enhancements on `client.ads.createCampaign` and `client.ads.updateAd`.
  
  - Both take an optional `enhancements: { advantagePlusCreative, features, multiAdvertiserAds }`, each value `'OPT_IN'` or `'OPT_OUT'`. `advantagePlusCreative` sets every Advantage+ creative feature that applies to the creative's format, `features` sets single ones, and `multiAdvertiserAds` is whether the ad may show next to other brands' ads. Leave it out and Meta's defaults apply, as before.
  - On `updateAd`, `enhancements` makes a new creative, so it needs `confirmReview: true`. Every new creative keeps the settings the ad already had, except the ones you send.
  - `client.ads.getAdTree` adds an optional `enhancements: { multiAdvertiserAds, features }` to each Meta ad's `creative`. `null`, or a feature missing from `features`, means Meta's default applies.

## 0.18.0

### Minor Changes

- 6c9f8b2: Meta Ads: choose the Page, edit and copy ads, and read budgets and creatives in the tree.
  
  - `client.ads.listAdPages({ query: { accountId } })` lists the Facebook Pages the connected user can run ads as. `isDefault` marks the Page used when `pageId` is left out.
  - `createCampaign` takes `pageId`, `urlTags` (tracking parameters such as `utm_source=facebook&utm_medium=paid`) and `dsa: { beneficiary, payor }` for ads that reach the EU. A missing DSA declaration answers `400 dsa_required`, and a Page the user can't advertise as answers `422 page_not_available`. `updateAdGroup` takes `dsa` too, and `listAdLeads` takes `pageId`.
  - `client.ads.updateAd({ path: { adId }, query, body })` renames an ad, changes its copy, replaces its creative or sets its URL tags. Any creative change sends the ad back to Meta's review, so the body needs `confirmReview: true`. Without it the call answers `409 confirmation_required`. Creative changes are limited to 4 an hour per ad (`429 creative_limit`).
  - `client.ads.copyAd({ path: { adId }, query, body: { adAccountId, adSetId?, name? } }, { idempotencyKey })` duplicates an ad, paused, into its own ad set or another. It answers 201, or 200 when the key replays an earlier copy.
  - `getAdTree` reports `budget`, `budgetType` (`daily` or `lifetime`) and `budgetRemaining` on campaigns and ad sets, in the account currency's major units, and a `creative` on each ad with its `headline`, `body`, `linkUrl`, `urlTags`, `thumbnailUrl`, `imageUrl` and `videoId`. Pass `includeVideoUrls: 'true'` to add a playable `videoUrl`. Meta expires it, so don't store it.

## 0.17.0

### Minor Changes

- 00b83eb: Instagram's and Facebook's paid partnership label on `client.posts.createPost`.
  
  - Instagram feed posts, Reels and carousels take `sponsors`, up to 2 brand usernames, and Instagram shows the "Paid partnership" label naming them. `isPaidPartnership: true` without `sponsors` labels the post without naming a brand. Stories don't take either.
  - The label needs an account connected through Facebook Login or Unified Login. An Instagram Login account gets `409 facebook_login_required`, and a sponsor that isn't a professional account gets `422 sponsor_not_found`.
  - Facebook posts of every shape take `sponsor: { pageId }`, the brand's numeric Facebook Page ID. An ID that isn't a Page gets `422 sponsor_not_found`; a Page Meta hasn't made eligible for branded content, or a brand that hasn't approved it, gets `422 provider_rejected`.

## 0.16.0

### Minor Changes

- e702070: Meta pixels and Conversions API, and richer message attachments.
  
  - `client.ads.listAdPixels({ query: { accountId, adAccountId } })` lists a Meta ad account's pixels (datasets) with `name`, `lastFiredTime`, `createdTime` and `unavailable`.
  - `client.ads.createAdPixel({ query, body: { adAccountId, name } })` creates a pixel and answers 201 with its id.
  - `client.ads.sendAdEvents({ query, body: { adAccountId, pixelId, events, testEventCode? } })` forwards 1–1,000 Conversions API events. `em`, `ph`, `fn`, `ln`, `ge`, `db`, `ct`, `st`, `zp` and `country` in `userData` must already be lowercase SHA-256 hex. Neither write is retried automatically.
  - Message attachments, on `listMessages` and in `parseWebhookEvent`'s `message.created` and `message.echo`, gain `thumbnailUrl` and `providerType` (Meta's raw kind, such as `ig_reel`, `template` or `story_mention`). Both read as null from a server that predates them. An Instagram post shared as a card now arrives as `share` with its link, title and picture, instead of an empty `file`.
  - `minDailyBudget` on `listAdAccounts` and `getAdAccount` is documented as minor units (cents) on Meta.

## 0.15.0

### Minor Changes

- 0e2205b: Safe retries for agent sign-up.
  
  - `Adeli.createAgentSignup(args, { idempotencyKey })` sends an `Idempotency-Key`. Calling again with the same key and body within 24 hours returns the first sign-up, with the same API key and claim link, as status 200, and creates nothing. The same key with a different body, or after the workspace was claimed, is 409 `idempotency_conflict`. The call is still never retried automatically.
  - Each network can now create 30 workspaces in 24 hours, and unclaimed workspaces are deleted 7 days after they were created.

## 0.14.0

### Minor Changes

- 854867d: `comment.created` events from `parseWebhookEvent` carry `data.mediaProductType`, the kind of post commented on: on Instagram `FEED`, `REELS`, `STORY` or `AD`, on Facebook `AD` for a post made for an ad and `FEED` for a published one, and null when the platform did not say (always null on TikTok, and on events from an API deployment that predates the field). `listComments` responses gain `post`, the selected post's details even when it is not among `posts` (such as an ad), and each post gains an optional `mediaProductType`.

## 0.13.0

### Minor Changes

- 082d3f4: Agent sign-up.
  
  - `Adeli.createAgentSignup({ body })` creates a Free workspace with no account and no API key. Every body field is optional: the person accepts the Terms of Service when they claim the workspace, and `termsAccepted: true` is still accepted. It returns the new key (shown once), a claim link for the agent's user, and a `client` already configured with the key. It is never retried.
  - `client.agentSignup.getAgentSignup()` returns whether the workspace has been claimed, and its claim link if not. `client.agentSignup.updateAgentSignup({ body: { contactEmail } })` sets the contact email and emails it the claim link.
  - `getMe` returns `claim` while an agent-made workspace is unclaimed.
- ada18ec: Messaging parity across Instagram, Facebook and WhatsApp.
  
  - New `messages` methods: `getMessageMedia` (a stored message's attachments, copying a failed WhatsApp file again), `reactToMessage` and `removeMessageReaction`, `sendConversationAction` (`typing_on`, `typing_off`, `mark_seen`) and `getMessagingUser` (name, username and picture of the person in a conversation).
  - `sendMessage` and `sendInstagramMessage` take an `idempotencyKey` option: a repeat with the same body answers `200` with the first message. Bodies gain `replyTo`, an `attachment` (an `uploadId` or a `url`; `text` becomes optional on Instagram and Facebook), a WhatsApp media body with `caption`, and a Facebook `recipient` of `{ id }` or `{ commentId }` with up to three `buttons`. The response is the stored message, and `id` is Adeli's message id.
  - Messages type `status` as `pending | sent | delivered | read | failed | received`, add `media` to `type`, and carry optional `attachments`. `createMediaUploads` accepts purpose `message_media` and platform `whatsapp`.
  - Webhooks: `parseWebhookEvent` types `message.status`, `message.echo` (with `source`), `message.deleted` and `message.reaction`, Facebook `comment.created` and `message.postback`, and `from.name` and `from.avatarUrl` on message events. Attachments gain `title` and `mediaId`.
  
  Breaking for exhaustive code: `MessageAttachmentType` adds `sticker`, `share`, `reel` and `post`, and Instagram reels and shares that arrived as `video` and `file` now arrive as `reel` and `share`. `parseWebhookEvent` reads an attachment type it does not know as `file` instead of throwing; give a `switch` over attachment or event types a `default`. Facebook `comment.created` events, which parsed as `unknown`, are now typed.

## 0.12.0

### Minor Changes

- 3272f69: Threads insights. `client.analytics.getThreadsAccountInsights({ query: { accountId, startDate?, endDate? } })` returns a Threads account's followers and its profile views, likes, replies, reposts, quotes and link clicks for up to 90 days, with a daily series of profile views. `client.analytics.getThreadsPostInsights({ query: { accountId, postIds? } })` returns lifetime views, likes, replies, reposts, quotes and shares for up to 25 posts, or the account's 25 newest, with `notFound` for ids that are not the account's posts.

## 0.11.0

### Minor Changes

- d118370: Plans: `usage.getUsage()` now reports the workspace's sends against its plan (Free, Starter or Business). **`resetsAt` is now `string | null`.** On Free, `period` is `'free'` and counts a lifetime allowance of 10 posts, 100 comments and 100 messages that never resets, so `resetsAt` is null; on Starter, `period` is the UTC month and `resetsAt` is the 1st of the next month. Code that parses `resetsAt` as a date must check for null first. Analytics operations can now return `402 plan_required` on Free, and the `402` descriptions on connect and send operations name the plan limit that refused them; these surface as the usual API errors with `error.code`.
- 9e6fb34: Threads: `threads` joins the platform enums. `posts.createPost({ body: { platform: 'threads', accountId, text, media?, replyControl?, topicTag?, thread? } })` publishes a Threads post, a carousel of 2 to 20 images or videos, or a thread, with `File` or `Blob` media staged automatically; a thread that stops part-way resolves with `status: 'partial'`. New `posts.deleteThreadsPost({ path: { postId }, query: { accountId, profileId? } })` deletes one. `refreshAccounts` can now return Threads accounts, and a `PermissionRequiredError` can name `threads`. Threads is offered on beta until Meta approves Adeli's Threads access; see the availability guide.

## 0.10.0

### Minor Changes

- 5f2fad3: New `messages.getInstagramConversation({ path: { igsid }, query: { accountId, profileId?, limit? } })` reads the newest messages (default 5, at most 20) of an Instagram account's conversation with one person, live, newest first, with each message's `direction`, `fromId`, `text` and `createdAt`. A postback button tap also appears there as an inbound message whose text is the button's title, so it finds a tap whose `message.postback` webhook never arrived. New types: `GetInstagramConversationPath`, `GetInstagramConversationQuery`, `InstagramConversationResponse` and `InstagramConversationMessage`.

## 0.9.0

### Minor Changes

- fc99a15: `startConnection` accepts Instagram `capabilities` and `forceReauth`, and connection sessions report `requestedPermissions`. New `InstagramCapabilities` presets (`engagement`, `publishing`, `all`) and the `InstagramConnectCapability` and `PermissionDescriptor` types make asking for only the permissions you need the easy path.

## 0.8.0

### Minor Changes

- 31987bb: **Breaking:** `posts.listPosts` returns one page: 25 posts by default, up to 100 with `limit`, newest first, with `nextCursor` (null when there are no more). Pass it back as `cursor` for older posts, or use the new `iteratePosts` / `iteratePostPages` helpers from `@adeli/sdk/helpers`, which follow `nextCursor` within `maxPages` (default 100). Code that relied on one call returning every post must page. A cursor is bound to the filters and `limit` it was made with (`400 invalid_cursor` otherwise).
  
  Add `analytics.getInstagramPostInsights({ query: { accountId, postIds? | since?, until?, limit? } })`: per-post Instagram insights (views, reach, likes, comments, shares, saves, interactions; reels add `avgWatchTimeMs`/`avgWatchTimeSec`, `totalWatchTimeMs`/`totalWatchTimeSec` and `skipRate`; stories add `replies` and `navigation`), served from Adeli's store with each post's `fetchedAt`, per-metric `warnings`, `notFound`, `nextUntil` and a `sync` status. Exports `InstagramPostInsights`, `InstagramPostInsightsQuery` and `InstagramPostInsightsResponse` from the analytics resource module.

## 0.7.0

### Minor Changes

- fc1cc54: Meta Ads: `ads.getAdTree`, `ads.getAdInsights`, `ads.getAdAccount` and `ads.listAdLeads` accept `refresh` (re-read from Meta, at most once a minute), and tree and insights responses may carry `stale: true` when an older stored copy was served while Meta was rate limiting. `ads.updateCampaign` and `ads.updateAdGroup` accept `confirmLargeChange` for a budget increase of more than 50%. Meta Ads changes may answer `429 ads_change_limited` with `Retry-After`, `409 confirmation_required` or `422 ads_writes_paused`.

## 0.6.0

### Minor Changes

- 1e1b7bd: Meta Ads: `ads.createCampaign` accepts full Meta campaigns (objective, budget, schedule, bid strategy, targeting, image, video or carousel creatives, Instagram identity, existing campaign or ad set, `validateOnly`); `ads.updateAdGroup`, `ads.listAdTargeting` and `ads.getAdInsights` serve Meta; new `ads.updateCampaign`, `ads.deleteAdGroup`, `ads.deleteAd`, `ads.estimateAdReach` and `ads.listAdInstagramAccounts`.

### Patch Changes

- cf2f062: TikTok Ads is now available on the production API: `startConnection` with `platform: 'tiktok_ads'` and the `client.ads` operations TikTok supports. No code changes; the README platform matrix and `docs/availability.md` mark it as production.

## 0.5.0

### Minor Changes

- ed1c3f6: List the replies to an Instagram story. `Message` gains optional `story` (`{ type: 'reply' | 'mention', id, url }` or `null`, the same shape as `message.created`'s `data.story`), exported as `MessageStory`. `listMessages` accepts `storyId`, a reply's `story.id`, and then returns only the inbound Instagram replies to that story; each reply's `sender` is the IGSID to message back with `sendInstagramMessage`. `storyId` can't be combined with `conversationKey` or a non-Instagram `platform` (400 `invalid_request`), and `iterateConversation` does not accept it.
- 5b18c26: Add `posts.listInstagramStories({ query: { accountId } })`, which lists an Instagram account's active stories, newest first, read live: `id`, `mediaType`, `mediaProductType`, `mediaUrl` (null for video with licensed audio), `thumbnailUrl`, `permalink`, `timestamp`, and `expiresAt` (24 hours after `timestamp`). Exports `InstagramStory`, `InstagramStoriesResponse` and `ListInstagramStoriesQuery`.

## 0.4.0

### Minor Changes

- 14c151f: Add `messages.getInstagramUser({ path: { igsid }, query: { accountId } })`, which reads someone who has messaged an Instagram account, live, with `user.isFollowing` (whether they follow the account), `isFollowedByAccount`, `username`, `name` and `followerCount`. Instagram answers only after the person has messaged the account or tapped one of its buttons; before that it is `409 user_consent_required`, and an unknown id is `404 user_not_found`. `MessageCreatedEvent` gains `data.story` (`MessageCreatedStory`, `{ type: 'reply' | 'mention', id, url }` or null): set when an Instagram message replies to the account's story or mentions the account in someone else's. A server that does not send `story` parses as `story: null`.
- 603b639: Schedule publications and save drafts. `createPublication` accepts `scheduledFor` (ISO 8601 with an offset, one minute to 365 days ahead), `timeZone`, and `draft`; a scheduled publication or draft answers `201` with status `scheduled` or `draft`, and `Publication` gains `scheduledFor`, `timeZone`, and `canceledAt`. New `publications.listPublications`, `updatePublication` (reschedule or replace the post), `publishPublication` (publish now), and `cancelPublication`; the three writes are never retried automatically. `Publication['status']` adds `scheduled`, `draft`, and `canceled`, so an exhaustive `switch` needs three new branches. `listPosts` returns scheduled posts first, with optional `status: 'scheduled'`, `scheduledFor`, and `publicationId` on `NormalizedPost`. `waitForPublication` keeps waiting through `scheduled` and `draft` and treats `canceled` as terminal.

### Patch Changes

- ee0cd74: Instagram publishing, analytics and comments are now available on the production API, alongside connect, profile, `listPosts` and messages. No code changes; the README platform matrix and `docs/availability.md` mark them as production.

## 0.3.1

### Patch Changes

- a61b072: Meta Ads (`meta_ads`) is now available on the production API: `startConnection` with `platform: 'meta_ads'`, Page selection, and every `client.ads` operation on a Meta Ads account no longer answer `422 provider_not_configured` there. No code changes; the README platform matrix and `docs/availability.md` mark Meta Ads as production.

## 0.3.0

### Minor Changes

- b57c093: `apiKey` now accepts a resolver, `string | (() => string | Promise<string>)`, exported as the `ApiKey` and `ApiKeyResolver` types. The SDK calls a resolver before every request attempt, retries included, and never caches its result, so a rotated key is used on the next attempt. Each resolved value is validated before it is sent: an empty, blank, non-string or invalid header value throws `ConfigurationError`, and a resolver that throws or rejects surfaces as `ConfigurationError` with the original error as `cause`. Neither is retried. Static string keys behave as before.
- f2772c5: Adds `usage.getUsage()`, which returns how many posts, messages and comments the workspace has sent this UTC month, across all its profiles, against the free plan's limits (1,000 posts, 10,000 messages and 10,000 comments per workspace), with `limit: null` once the workspace has billing. On the free plan, a send past a limit now fails with `402 usage_limit_reached`, whose `details` carry `kind`, `limit`, `used`, `resetsAt` and `billingUrl`. `createPost`, `uploadYouTubeVideo`, `createPublication`, `retryPublication`, `sendMessage`, `sendInstagramMessage` and `createComment` can return it. It is not retried: it clears at `resetsAt` or once a card is added.
- 5daca5b: Add LinkedIn Ads: the `linkedin_ads` account and connect platform, the LinkedIn body for `createCampaign` (sponsor a Page post as draft campaigns), `linkedin_ads` on `setAdStatus` with `level`, professional-demographic `breakdown` values on `getAdInsights` (`job_function`, `seniority`, `industry`, `company_size`) with a `label` per row, LinkedIn on `updateAdGroup` and `listAdTargeting` (`locations`, `job_functions`, `seniorities`, `industries`, `company_sizes`, with `q`), and the member's `role`, `readOnly` and `organizationUrn` on LinkedIn ad accounts. A profile holding any two ad networks now needs `accountId` or `platform` on Ads calls.
- b737250: Add `client.analytics.getLinkedInAccountInsights` and `client.analytics.getLinkedInPostInsights` for LinkedIn Pages and personal profiles.
- 9df4ce1: Widen the LinkedIn `createPost` variant: `image` also takes a staged `{ upload_id, title? }`, and a post can instead carry `images` (2–20), a `video`, or a PDF `document`, each staged with `createMediaUploads`, which now accepts `platform: 'linkedin'`. Add optional organization `mentions`. Code that narrows LinkedIn `image` to the base64 shape, or switches exhaustively over the media-upload platform, needs a new branch.
- b737250: Add typed LinkedIn connection, account, and text/single-image post variants for a member's personal profile or an organization Page, through the private-preview Community Management integration.
- b57c093: Type `message.created` webhook events (`MessageCreatedEvent`): an inbound Instagram, Facebook or WhatsApp direct message with `messageId`, `conversationKey`, `from`, `text` (null for attachments only), `attachments`, `replyTo` and `isEcho`. Webhooks register for the new `facebook` and `whatsapp` platforms (`WebhookPlatform`), and `testWebhook` sends `message.created` samples. Every message from `listMessages` and `sendMessage` carries an optional `conversationKey`, and `listMessages` accepts `conversationKey` (with `accountId`), `cursor` and `limit` to read one conversation newest page first, returning `nextCursor` toward older messages; `iterateConversation` and `iterateConversationPages` in `@adeli/sdk/helpers` follow that cursor. `sendMessage` accepts WhatsApp free `text` inside the 24-hour window as well as a template. Code that switched exhaustively over webhook event types or platforms should handle the new members.
- 168f236: Type TikTok `comment.created` webhook events (`TikTokCommentCreatedEvent`, with `from.displayName`) instead of parsing them as `unknown`, and add `webhooks.testWebhook()` to send a signed sample event to a receiver. Every parsed event now carries `test`, true only for samples. `CommentCreatedEvent` is now a union of the Instagram and TikTok events: code that read `event.platform` as always `'instagram'` after checking `event.type === 'comment.created'` should check the platform too.
- 1dc0593: Add `client.publications` to publish one post to several accounts: `createPublication()` (with an optional `idempotencyKey`, which also makes the create eligible for opt-in retries), `getPublication()`, and `retryPublication()`, which re-runs only failed targets. `waitForPublication()` in `@adeli/sdk/helpers` polls until the publication is `published`, `partial`, or `failed` and reports each snapshot through `onProgress`. A shared `Blob`/`File` in a publication is uploaded once for every platform that uses it. `posts.createMediaUploads()` accepts `platforms` (several platforms for one upload) instead of `platform`, and TikTok `createPost` bodies accept `remove_editor_attribution`.
- 71eec5d: `webhooks.createWebhook()` accepts an optional `platform` (`'instagram'` or `'tiktok'`) to receive one platform's events only, and every `Webhook` returned by `createWebhook()` and `listWebhooks()` now carries `platform` (typed optional for compatibility, always sent), `null` for a webhook that receives every supported platform. Omitting `platform` keeps the previous behavior. `message.postback` with `platform: 'tiktok'` is refused with `422 unsupported_for_platform`.

## 0.2.1

### Patch Changes

- 666b95f: small readme.md update for SEO backlinking improvements

## 0.2.0

### Minor Changes

- 97c12ba: Instagram connects through Meta's Instagram API with Unified Login. `authMethod` on connection sessions and Instagram accounts gains `"unified_login"`, the value every new Instagram connection reports; `"instagram_login"` and `"facebook_login"` remain for accounts connected earlier, and are deprecated as `startConnection` inputs (they run Unified Login too).
  
  **Breaking:** `refreshAccounts` can return `expiresAt: null` for an Instagram account connected with Unified Login, whose token does not expire. Handle `null` wherever you parse `expiresAt` as a date.
- 910816b: Support Node.js 22 and later, and Cloudflare Workers with `nodejs_compat`.

## 0.1.1

### Patch Changes

- 94f660e: empty release to test publishing to npmjs

## 0.1.0

### Minor Changes

- Initial release of the server-side TypeScript SDK for Adeli on Node.js 24, with ESM and CommonJS entry points (`@adeli/sdk`, `@adeli/sdk/helpers`, `@adeli/sdk/uploads`), zero runtime dependencies, and types generated from the pinned OpenAPI contract.
- Add universal direct-to-S3 media uploads, staged post references, the `createMediaUploads` operation, and durable Instagram publication status/polling helpers while retaining file-oriented post helpers.
- Add the `meta_ads` platform for accounts and `startConnection`. Ads operations take a Meta Ads account, connected separately from Facebook: pass its `accountId` (or a `profileId`), and Ads responses report `platform: 'meta_ads'`. A Facebook account id is not accepted by Ads operations and returns `account_not_found`. Campaign records add `metaAdsConnectionId`.
- Add TikTok Ads: the `tiktok_ads` account platform, TikTok bodies for `createCampaign` and `setAdStatus` (with `level`), audience `breakdown` on `getAdInsights`, and the TikTok-only `updateAdGroup`, `listAdTargeting`, `listAdIdentities`, and `createAdIdentity` operations.
- Add the nullable `authorId` to comments returned by `listComments` and `createComment`. Instagram `createComment` now returns the full created comment.
- Add `client.messages.sendInstagramMessage` for `POST /api/v1/messages/instagram`: Instagram DMs to a person (`recipient: { id }`) or private replies to a comment (`recipient: { commentId }`), with up to three optional `postback` or `url` buttons. `sendMessage` is unchanged.
- Add `client.webhooks` (`listWebhooks`, `createWebhook`, `deleteWebhook`) for profile-scoped webhooks that deliver `comment.created` and `message.postback` events. `createWebhook` returns the signing secret once. Add `verifyWebhookSignature` and `parseWebhookEvent` to `@adeli/sdk/helpers`: verify the `Adeli-Signature` header against the raw body (constant-time, 300-second default tolerance), then parse it into a typed event, with unrecognised types parsed as `type: 'unknown'`.
