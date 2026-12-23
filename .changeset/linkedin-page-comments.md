---
"@adeli/sdk": minor
---

LinkedIn Page comments and post deletion. `comments.listComments`, `createComment` and `deleteComment` accept `platform: 'linkedin'` for a connected LinkedIn Page; post and comment ids are LinkedIn URNs, every LinkedIn comment write needs `postId`, and text is capped at 1,250 characters. `updateComment` returns `422 not_supported` for LinkedIn, and a personal-profile connection returns `422 not_supported` for comments. New `posts.deleteLinkedInPost({ path: { postId }, query: { accountId } })` deletes a post the connected Page or profile authored. The README platform matrix and `docs/availability.md` list LinkedIn comments and post deletion. The OpenAPI snapshot also picks up `createAdLeadForm` and current `createCampaign` and `getInstagramPostStatus` schemas from the API; their typed resource methods ship separately.
