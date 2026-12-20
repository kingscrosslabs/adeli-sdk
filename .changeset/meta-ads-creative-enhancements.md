---
'@adeli/sdk': minor
---

Meta's creative enhancements on `client.ads.createCampaign` and `client.ads.updateAd`.

- Both take an optional `enhancements: { advantagePlusCreative, features, multiAdvertiserAds }`, each value `'OPT_IN'` or `'OPT_OUT'`. `advantagePlusCreative` sets every Advantage+ creative feature that applies to the creative's format, `features` sets single ones, and `multiAdvertiserAds` is whether the ad may show next to other brands' ads. Leave it out and Meta's defaults apply, as before.
- On `updateAd`, `enhancements` makes a new creative, so it needs `confirmReview: true`. Every new creative keeps the settings the ad already had, except the ones you send.
- `client.ads.getAdTree` adds an optional `enhancements: { multiAdvertiserAds, features }` to each Meta ad's `creative`. `null`, or a feature missing from `features`, means Meta's default applies.
