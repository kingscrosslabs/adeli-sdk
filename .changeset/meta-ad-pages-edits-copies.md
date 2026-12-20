---
'@adeli/sdk': minor
---

Meta Ads: choose the Page, edit and copy ads, and read budgets and creatives in the tree.

- `client.ads.listAdPages({ query: { accountId } })` lists the Facebook Pages the connected user can run ads as. `isDefault` marks the Page used when `pageId` is left out.
- `createCampaign` takes `pageId`, `urlTags` (tracking parameters such as `utm_source=facebook&utm_medium=paid`) and `dsa: { beneficiary, payor }` for ads that reach the EU. A missing DSA declaration answers `400 dsa_required`, and a Page the user can't advertise as answers `422 page_not_available`. `updateAdGroup` takes `dsa` too, and `listAdLeads` takes `pageId`.
- `client.ads.updateAd({ path: { adId }, query, body })` renames an ad, changes its copy, replaces its creative or sets its URL tags. Any creative change sends the ad back to Meta's review, so the body needs `confirmReview: true`. Without it the call answers `409 confirmation_required`. Creative changes are limited to 4 an hour per ad (`429 creative_limit`).
- `client.ads.copyAd({ path: { adId }, query, body: { adAccountId, adSetId?, name? } }, { idempotencyKey })` duplicates an ad, paused, into its own ad set or another. It answers 201, or 200 when the key replays an earlier copy.
- `getAdTree` reports `budget`, `budgetType` (`daily` or `lifetime`) and `budgetRemaining` on campaigns and ad sets, in the account currency's major units, and a `creative` on each ad with its `headline`, `body`, `linkUrl`, `urlTags`, `thumbnailUrl`, `imageUrl` and `videoId`. Pass `includeVideoUrls: 'true'` to add a playable `videoUrl`. Meta expires it, so don't store it.
