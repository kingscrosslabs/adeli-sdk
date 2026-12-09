---
'@adeli/sdk': minor
---

Safe retries for agent sign-up.

- `Adeli.createAgentSignup(args, { idempotencyKey })` sends an `Idempotency-Key`. Calling again with the same key and body within 24 hours returns the first sign-up, with the same API key and claim link, as status 200, and creates nothing. The same key with a different body, or after the workspace was claimed, is 409 `idempotency_conflict`. The call is still never retried automatically.
- Each network can now create 30 workspaces in 24 hours, and unclaimed workspaces are deleted 7 days after they were created.
