---
'@adeli/sdk': minor
---

Instagram's and Facebook's paid partnership label on `client.posts.createPost`.

- Instagram feed posts, Reels and carousels take `sponsors`, up to 2 brand usernames, and Instagram shows the "Paid partnership" label naming them. `isPaidPartnership: true` without `sponsors` labels the post without naming a brand. Stories don't take either.
- The label needs an account connected through Facebook Login or Unified Login. An Instagram Login account gets `409 facebook_login_required`, and a sponsor that isn't a professional account gets `422 sponsor_not_found`.
- Facebook posts of every shape take `sponsor: { pageId }`, the brand's numeric Facebook Page ID. An ID that isn't a Page gets `422 sponsor_not_found`; a Page Meta hasn't made eligible for branded content, or a brand that hasn't approved it, gets `422 provider_rejected`.
