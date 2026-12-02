---
"@adeli/sdk": minor
---

Threads insights. `client.analytics.getThreadsAccountInsights({ query: { accountId, startDate?, endDate? } })` returns a Threads account's followers and its profile views, likes, replies, reposts, quotes and link clicks for up to 90 days, with a daily series of profile views. `client.analytics.getThreadsPostInsights({ query: { accountId, postIds? } })` returns lifetime views, likes, replies, reposts, quotes and shares for up to 25 posts, or the account's 25 newest, with `notFound` for ids that are not the account's posts.
