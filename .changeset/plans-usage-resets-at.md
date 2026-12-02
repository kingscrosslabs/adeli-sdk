---
"@adeli/sdk": minor
---

Plans: `usage.getUsage()` now reports the workspace's sends against its plan (Free, Starter or Business). **`resetsAt` is now `string | null`.** On Free, `period` is `'free'` and counts a lifetime allowance of 10 posts, 100 comments and 100 messages that never resets, so `resetsAt` is null; on Starter, `period` is the UTC month and `resetsAt` is the 1st of the next month. Code that parses `resetsAt` as a date must check for null first. Analytics operations can now return `402 plan_required` on Free, and the `402` descriptions on connect and send operations name the plan limit that refused them; these surface as the usual API errors with `error.code`.
