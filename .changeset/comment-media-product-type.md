---
'@adeli/sdk': minor
---

`comment.created` events from `parseWebhookEvent` carry `data.mediaProductType`, the kind of post commented on: on Instagram `FEED`, `REELS`, `STORY` or `AD`, on Facebook `AD` for a post made for an ad and `FEED` for a published one, and null when the platform did not say (always null on TikTok, and on events from an API deployment that predates the field). `listComments` responses gain `post`, the selected post's details even when it is not among `posts` (such as an ad), and each post gains an optional `mediaProductType`.
