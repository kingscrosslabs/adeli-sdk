<p align="center">
  <img src="https://raw.githubusercontent.com/kingscrosslabs/adeli-sdk/main/.github/assets/logo.svg" width="120" height="120" alt="Adeli logo" />
  <h1 align="center">Adeli SDK</h1>
  <p align="center">
    The official TypeScript SDK for <a href="https://www.tryadeli.com">Adeli</a>, the unified social media and ads API.
  </p>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@adeli/sdk"><img src="https://img.shields.io/npm/v/@adeli/sdk?color=0a807a&label=npm" alt="npm version" /></a>
  <a href="https://github.com/kingscrosslabs/adeli-sdk/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/kingscrosslabs/adeli-sdk/ci.yml?branch=main&label=CI" alt="CI status" /></a>
  <a href="https://github.com/kingscrosslabs/adeli-sdk/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@adeli/sdk?color=0a807a" alt="MIT license" /></a>
  <img src="https://img.shields.io/node/v/@adeli/sdk?color=339933&logo=nodedotjs&logoColor=white" alt="Node.js version" />
  <img src="https://img.shields.io/badge/types-included-3178c6?logo=typescript&logoColor=white" alt="TypeScript types included" />
</p>

<p align="center">
  <a href="https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/client.md">Docs</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="https://www.tryadeli.com/docs/api">API reference</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/publishing.md">Publishing guide</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="https://github.com/kingscrosslabs/adeli-sdk/tree/main/examples">Examples</a>
  <span>&nbsp;&nbsp;•&nbsp;&nbsp;</span>
  <a href="https://github.com/kingscrosslabs/adeli-sdk/blob/main/CHANGELOG.md">Changelog</a>
</p>

<br />

## Introduction

The Adeli SDK is a TypeScript client for the [Adeli API](https://www.tryadeli.com). Create the `adeli` object to post on social media, read or reply to comments and messages, analyze account insights, or manage ads.

```ts
import { Adeli } from '@adeli/sdk';

const adeli = new Adeli(); // reads ADELI_API_KEY

// publish
await adeli.posts.createPost({
  body: { platform: 'x', accountId, text: 'Shipped with @adeli/sdk 🚀' },
});

// read
const { data } = await adeli.accounts.listAccounts();
data.accounts; // every connected account, fully typed
```

- Types generated from the Adeli OpenAPI contract
- Zero runtime dependencies, with ESM and CommonJS builds
- Runs on Node.js 22+, Vercel functions, and Cloudflare Workers
- Media uploads that stream straight to storage
- Bounded polling, comment and conversation iterators, and webhook verification
- No retries unless you opt in, and a typed error class for each failure

## Installation

```sh
npm install @adeli/sdk
```

```sh
export ADELI_API_KEY="..." # from https://app.tryadeli.com
```

Your API key is a secret. Create the client only in server code, and never expose the key through a `NEXT_PUBLIC_` or `VITE_` env var. On Cloudflare Workers without `nodejs_compat`, pass `apiKey` explicitly.

`apiKey` can also be a function returning a string or a promise of one. The SDK calls it before every request attempt and never caches the result, so rotated keys from a secret store are picked up right away:

```ts
const adeli = new Adeli({ apiKey: async () => (await secrets.get('adeli-api-key')).value });
```

See [Rotating keys with a resolver](https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/client.md#rotating-keys-with-a-resolver).

## Basic usage

Every call resolves to `{ data, status, headers }`.

```ts
const { data } = await adeli.profiles.listProfiles();
//      ^? { profiles: Profile[] }
```

The client is grouped by resource: `profiles`, `accounts`, `posts`, `publications`, `comments`, `messages`, `analytics`, `ads`, `webhooks`, and `usage`. Agent sign-up, which needs no API key, is static methods on `Adeli`.

### Sign up as an agent

An agent with no Adeli account can start a sign-up itself. `Adeli.createAgentSignup` needs no API key and returns a claim link for your user and a `signupToken`. There is no API key until a person claims the sign-up; then `Adeli.waitForAgentSignupApiKey` collects it and returns a client that uses it:

```ts
import { Adeli } from '@adeli/sdk';

const { data: signup } = await Adeli.createAgentSignup(
  { body: { agentName: 'My agent', contactEmail: 'user@example.com' } },
  { idempotencyKey: crypto.randomUUID() },
);
// Store signup.signupId and signup.signupToken (shown once). Give signup.claim.url to your user:
// whoever opens it, signs in and accepts the Terms owns the workspace.
const { data: key, client } = await Adeli.waitForAgentSignupApiKey(
  { signupId: signup.signupId, signupToken: signup.signupToken },
  { pollIntervalSeconds: signup.pollIntervalSeconds, maxWaitMs: 30 * 60_000 },
);
// Store key.apiKey: it is returned once. client already uses it.
```

`waitForAgentSignupApiKey` polls at `pollIntervalSeconds` (5), honours `Retry-After`, and rejects on `410 claim_expired`, `409 api_key_already_issued` (the key was already collected; the owner can reveal or rotate it under Settings → API keys), after `maxWaitMs` (default 15 minutes) with `TimeoutError`, or when `signal` aborts. To poll yourself, call `Adeli.collectAgentSignupApiKey`: it answers 202 `{ status: 'pending' }` until the claim and 200 `{ status: 'claimed', apiKey }` once, and polling faster than `pollIntervalSeconds` is 429 `slow_down`. `Adeli.getAgentSignup` reads the claim, and `Adeli.updateAgentSignup({ signupId, signupToken, body: { contactEmail } })` sets the contact email and emails it the link. These calls send the signup token as the bearer credential, never an API key, and redact it from errors.

Unclaimed sign-ups expire 7 days after they were made. `contactEmail` is optional and used only to send the claim link and one reminder. Each network can start 30 sign-ups in 24 hours, and `createAgentSignup` is never retried automatically. To retry after a lost response, call again with the same `idempotencyKey`: within 24 hours it returns the first sign-up, with the same signup token (status 200), and the same key with a different body is 409 `idempotency_conflict`. See [Agent sign-up](https://www.tryadeli.com/docs/agent-signup).

### Connect an account

```ts
import { waitForConnection } from '@adeli/sdk/helpers';

const session = await adeli.profiles.startConnection({
  path: { profileId },
  body: { platform: 'tiktok', redirectUrl: 'https://example.com/connected' },
});

// send the user to session.data.authUrl, then:
await waitForConnection(
  adeli,
  { path: { profileId, connectionSessionId: session.data.id } },
  { intervalMs: 2_000, timeoutMs: 300_000 },
);
```

### Request only the permissions you need

For Instagram, pass `capabilities` to ask only for what your product does. The consent screen then leaves out the rest, which makes customers more likely to approve it. `InstagramCapabilities` has presets:

```ts
import { InstagramCapabilities } from '@adeli/sdk';

const session = await adeli.profiles.startConnection({
  path: { profileId },
  body: {
    platform: 'instagram',
    redirectUrl: 'https://example.com/connected',
    // Comments and DMs only: no publishing, no Insights.
    capabilities: [...InstagramCapabilities.engagement],
    // Skip Instagram's password prompt when the browser is already logged in.
    forceReauth: false,
  },
});

session.data.requestedPermissions; // what the consent screen will ask for
```

| Preset | Capabilities | For |
| --- | --- | --- |
| `engagement` | `profile.read`, `feed.read`, `comments.read`, `comments.manage`, `inbox.read`, `inbox.send` | Comment and DM tools |
| `publishing` | `profile.read`, `feed.read`, `post.publish` | Schedulers |
| `all` | every capability | The same as leaving `capabilities` out |

`profile.read` is always included. With Facebook Login, the three Page permissions it needs to find the account are always added, and a narrower request applies only where Adeli has the matching Facebook configuration; otherwise it asks for everything. An account then reports what it was granted in `capabilities`, and a call it wasn't granted throws `PermissionRequiredError` (`403 permission_required`). To add a permission later, start another connect with more capabilities; the `accountId` stays the same. See `examples/connect-instagram-minimal.ts`.

### Upload a video

```ts
import { fileFromPath } from '@adeli/sdk/uploads';

await adeli.posts.createPost({
  body: {
    platform: 'tiktok',
    accountId,
    video: await fileFromPath('./launch.mp4', { contentType: 'video/mp4' }),
    music_usage_confirmed: true,
  },
});
```

`fileFromPath` is for Node.js. You can pass any `Blob` or `File` as media in any runtime.

### Publish to several accounts

```ts
import { waitForPublication } from '@adeli/sdk/helpers';

const publication = await adeli.publications.createPublication({
  body: {
    content: 'Launch day',
    media: [await fileFromPath('./launch.mp4', { contentType: 'video/mp4' })],
    platforms: [
      { platform: 'tiktok', accountId: tiktokId, options: { music_usage_confirmed: true } },
      { platform: 'youtube', accountId: youtubeId, options: { privacy_status: 'private', made_for_kids: false } },
    ],
  },
});

const done = await waitForPublication(
  adeli,
  { path: { publicationId: publication.data.id } },
  { intervalMs: 3_000, timeoutMs: 600_000 },
);
// done.data.status is 'published', 'partial', or 'failed'; each target has its own status and error.
```

The video is uploaded once for both platforms.

### Iterate comments

```ts
import { iterateComments } from '@adeli/sdk/helpers';

for await (const comment of iterateComments(
  adeli,
  { query: { platform: 'youtube', accountId } },
  { maxPages: 10, timeoutMs: 60_000 },
)) {
  console.log(comment.id);
}
```

### Read a conversation

Every message carries a `conversationKey` (`<platform>:<counterparty id>`), as does every `message.created` webhook. `iterateConversation` walks one conversation from its newest message back, following `nextCursor`:

```ts
import { iterateConversation } from '@adeli/sdk/helpers';

for await (const message of iterateConversation(
  adeli,
  { query: { accountId, conversationKey: 'instagram:17841400000000001', limit: 50 } },
  { maxPages: 5 },
)) {
  console.log(message.direction, message.body);
}
```

### Verify webhooks

```ts
import { parseWebhookEvent, verifyWebhookSignature } from '@adeli/sdk/helpers';

export async function POST(request: Request) {
  const payload = await request.text();
  const valid = verifyWebhookSignature({
    payload,
    header: request.headers.get('Adeli-Signature'),
    secret: process.env.ADELI_WEBHOOK_SECRET!,
  });
  if (!valid) return new Response('Invalid signature', { status: 401 });

  const event = parseWebhookEvent(payload);
  if (event.type === 'comment.created' && event.platform === 'tiktok') {
    // event.data.text, event.data.from.username, event.data.mediaId (the video id)
  }
  if (event.type === 'message.created') {
    // An inbound Instagram, Facebook or WhatsApp DM: event.platform, event.data.conversationKey,
    // event.data.from (id, username, name, avatarUrl), event.data.text (null for attachments only),
    // event.data.attachments
  }
  if (event.type === 'message.status') {
    // event.data.messageId was delivered, read, or (WhatsApp) failed with event.data.error
  }
  return new Response(null, { status: 204 });
}
```

#### Try it locally

A receiver can be one line of Node.js. Run it in a folder where `@adeli/sdk` is installed, with the secret `createWebhook` returned:

```sh
ADELI_WEBHOOK_SECRET=whsec_... node --input-type=module -e 'import{createServer}from"node:http";import{verifyWebhookSignature,parseWebhookEvent}from"@adeli/sdk/helpers";createServer(async(q,s)=>{let b="";for await(const d of q)b+=d;const ok=verifyWebhookSignature({payload:b,header:q.headers["adeli-signature"],secret:process.env.ADELI_WEBHOOK_SECRET});console.log(ok?parseWebhookEvent(b):"bad signature");s.writeHead(ok?204:401).end()}).listen(4242)'
```

Register it, then fire a signed sample event at it. `http://localhost` URLs work against an Adeli running on the same machine; for `app.tryadeli.com`, expose the receiver through an HTTPS tunnel and register that URL instead.

```ts
const { data: created } = await adeli.webhooks.createWebhook({ body: { profileId, url: 'http://localhost:4242', events: ['comment.created'] } });
const { data: result } = await adeli.webhooks.testWebhook({ path: { webhookId: created.webhook.id } });
console.log(result.delivered, result.statusCode); // true 204
```

Events by platform (`createWebhook` with `platform` receives only that platform's events; a platform with an event it does not send is `422 unsupported_for_platform`):

| Platform    | Events |
| ----------- | ------ |
| `instagram` | `comment.created`, `message.postback`, `message.created`, `message.status`, `message.echo`, `message.deleted`, `message.reaction` |
| `tiktok`    | `comment.created` |
| `facebook`  | `comment.created`, `message.postback`, `message.created`, `message.status`, `message.echo`, `message.deleted`, `message.reaction` |
| `whatsapp`  | `message.created`, `message.status`, `message.echo`, `message.reaction` |

A webhook receives only the events it lists. `message.created` is an inbound direct message; the account's own sends are never a `message.created`, so a bot that answers every one does not answer itself. They arrive as `message.echo` instead, with `data.source` `api` for a send made through Adeli and `native_app` for one typed in the platform's app. `message.status` reports `delivered`, `read` or (WhatsApp) `failed` for a message the account sent; `message.deleted` an unsend; `message.reaction` a reaction added (`action: 'react'`) or removed (`'unreact'`). An event type this SDK version does not know parses as `type: 'unknown'`.

`event.data.attachments[].type` is `image`, `video`, `audio`, `file`, `sticker`, `share`, `reel` or `post`, with `url`, `title` and `mediaId`. More types may be added: `parseWebhookEvent` reads a type it does not know as `file`, so a `switch` over the type keeps compiling after an upgrade only if it has a `default`. A WhatsApp file Adeli could not copy has `url: null` and a `mediaId`; `client.messages.getMessageMedia({ path: { messageId }, query: { accountId } })` copies it again.

On Instagram, `event.data.story` is `{ type: 'reply' | 'mention', id, url }` when the message replies to the account's story or mentions it in someone else's, and null otherwise. To gate a flow on a follow, read the sender with `client.messages.getInstagramUser({ path: { igsid: event.data.from.id }, query: { accountId: event.accountId } })` and check `user.isFollowing`; Instagram answers once the person has messaged the account or tapped one of its buttons, and `409 user_consent_required` before that.

See `examples/webhook-receiver.ts` for a fuller receiver.

### Send messages

Reply to a `message.created` event, quoting the message it answers:

```ts
await adeli.messages.sendMessage(
  { body: { platform: 'instagram', accountId, recipient: event.data.from.id, text: 'On its way!', replyTo: { messageId: event.data.messageId } } },
  { idempotencyKey: `reply-${event.id}` },
);
```

Instagram and Facebook take `text`, an `attachment` (`{ type, uploadId }` from `createMediaUploads` with purpose `message_media`, or `{ type, url }`), or both. WhatsApp takes a `template`, `text`, or an `attachment` with an optional `caption`. Facebook's `recipient` may be `{ commentId }` for a private reply, and its text may carry up to three `buttons`. With an `idempotencyKey`, a repeat with the same body answers `200` with the first message and sends nothing; a different body is `409 idempotency_conflict`. Sends are never retried automatically.

`messages.reactToMessage` and `messages.removeMessageReaction` react to a message as the account, `messages.sendConversationAction` shows typing or marks a conversation seen, and `messages.getMessagingUser` reads the person's name, username and picture.

### Handle errors

```ts
import { AdeliApiError, PermissionRequiredError, RateLimitError, TimeoutError } from '@adeli/sdk';

try {
  await adeli.posts.createPost({ body });
} catch (error) {
  if (error instanceof PermissionRequiredError) {
    // reconnect the account with more permissions
  } else if (error instanceof RateLimitError) {
    // back off
  } else if (error instanceof TimeoutError) {
    // outcome unknown: check before you send it again
  } else if (error instanceof AdeliApiError) {
    console.error(error.status, error.code, error.details);
  }
}
```

See [`examples/`](https://github.com/kingscrosslabs/adeli-sdk/tree/main/examples) for complete, type-checked examples.

## Supported platforms

| Platform   | Connect | Publish | Analytics | Comments | Messages | Ads |
| ---------- | :-----: | :-----: | :-------: | :------: | :------: | :-: |
| Instagram  |   ✅    |   ✅    |    ✅     |    ✅    |    ✅    |     |
| Facebook   |   ✅    |   🧪    |    🧪     |    🧪    |    ✅    |     |
| TikTok     |   ✅    |   ✅    |    ✅     |    ✅    |          |     |
| YouTube    |   ✅    |   ✅    |    ✅     |    ✅    |          |     |
| X          |   ✅    |   ✅    |           |          |          |     |
| Bluesky    |   ✅    |   ✅    |           |          |          |     |
| Threads    |   ✅    |   ✅    |    ✅     |          |          |     |
| Meta Ads   |   ✅    |         |           |          |          | ✅  |
| TikTok Ads |   ✅    |         |           |          |          | ✅  |
| LinkedIn Ads |   ✅    |         |           |          |          | ✅  |

✅ production&nbsp;&nbsp;🧪 beta, pending provider review. See [Feature availability](https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/availability.md).

## Runtimes

| Import               | Contents                                                | Runs on                                                         |
| -------------------- | ------------------------------------------------------- | --------------------------------------------------------------- |
| `@adeli/sdk`         | The `Adeli` client, types, and error classes            | Node.js 22+, Vercel functions, Cloudflare Workers               |
| `@adeli/sdk/helpers` | Polling, iterators, and webhook verification            | Same. Webhook verification needs `node:crypto` (Workers: `nodejs_compat`) |
| `@adeli/sdk/uploads` | `fileFromPath` and `blobFromPath`                       | Node.js only                                                    |

The SDK throws in browsers.

## Documentation

- [Client and request semantics](https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/client.md): retries, timeouts, errors, and runtimes
- [Publishing and uploads](https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/publishing.md): payloads for each platform, and partial outcomes
- [API reference](https://www.tryadeli.com/docs/api): every operation
- [Feature availability](https://github.com/kingscrosslabs/adeli-sdk/blob/main/docs/availability.md): production compared with beta

## License

[MIT](https://github.com/kingscrosslabs/adeli-sdk/blob/main/LICENSE) © King's Cross Labs
