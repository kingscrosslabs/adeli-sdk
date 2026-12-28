---
"@adeli/sdk": minor
---

Choose a Facebook account's Page from your own app: `accounts.listFacebookPages({ path })` lists the Pages the login can connect (no Page tokens), and `accounts.selectFacebookPage({ path, body: { pageId } })` binds one, after which the account and its connect session become `connected`. While a Facebook session waits for a Page, `getConnection` now returns the pending `accountId` with status `processing`.
