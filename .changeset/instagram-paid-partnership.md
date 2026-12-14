---
'@adeli/sdk': minor
---

Instagram's paid partnership label on `client.posts.createPost`.

- Instagram feed posts, Reels and carousels take `sponsors`, up to 2 brand usernames, and Instagram shows the "Paid partnership" label naming them. `isPaidPartnership: true` without `sponsors` labels the post without naming a brand. Stories don't take either.
- The label needs an account connected through Facebook Login or Unified Login. An Instagram Login account gets `409 facebook_login_required`, and a sponsor that isn't a professional account gets `422 sponsor_not_found`.
