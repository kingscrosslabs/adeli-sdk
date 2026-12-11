---
'@adeli/sdk': minor
---

Meta pixels and Conversions API, and richer message attachments.

- `client.ads.listAdPixels({ query: { accountId, adAccountId } })` lists a Meta ad account's pixels (datasets) with `name`, `lastFiredTime`, `createdTime` and `unavailable`.
- `client.ads.createAdPixel({ query, body: { adAccountId, name } })` creates a pixel and answers 201 with its id.
- `client.ads.sendAdEvents({ query, body: { adAccountId, pixelId, events, testEventCode? } })` forwards 1–1,000 Conversions API events. `em`, `ph`, `fn`, `ln`, `ge`, `db`, `ct`, `st`, `zp` and `country` in `userData` must already be lowercase SHA-256 hex. Neither write is retried automatically.
- Message attachments, on `listMessages` and in `parseWebhookEvent`'s `message.created` and `message.echo`, gain `thumbnailUrl` and `providerType` (Meta's raw kind, such as `ig_reel`, `template` or `story_mention`). Both read as null from a server that predates them. An Instagram post shared as a card now arrives as `share` with its link, title and picture, instead of an empty `file`.
- `minDailyBudget` on `listAdAccounts` and `getAdAccount` is documented as minor units (cents) on Meta.
