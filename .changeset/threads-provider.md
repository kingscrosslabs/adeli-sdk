---
"@adeli/sdk": minor
---

Threads: `threads` joins the platform enums. `posts.createPost({ body: { platform: 'threads', accountId, text, media?, replyControl?, topicTag?, thread? } })` publishes a Threads post, a carousel of 2 to 20 images or videos, or a thread, with `File` or `Blob` media staged automatically; a thread that stops part-way resolves with `status: 'partial'`. New `posts.deleteThreadsPost({ path: { postId }, query: { accountId, profileId? } })` deletes one. `refreshAccounts` can now return Threads accounts, and a `PermissionRequiredError` can name `threads`. Threads is offered on beta until Meta approves Adeli's Threads access; see the availability guide.
