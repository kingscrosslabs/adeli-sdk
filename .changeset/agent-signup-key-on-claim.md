---
'@adeli/sdk': minor
---

**Breaking:** agent sign-up hands out the API key only after a person claims it.

- `Adeli.createAgentSignup` returns `{ signupId, signupToken, claim, pollIntervalSeconds, nextSteps, docs }` and no longer creates a workspace or returns `apiKey`, `organizationId`, `profileId`, `limits` or a `client`. Store `signupToken`: it is shown once, and the same `idempotencyKey` replays it within 24 hours.
- `Adeli.waitForAgentSignupApiKey({ signupId, signupToken }, { pollIntervalSeconds, maxWaitMs, signal })` polls until your user claims the sign-up and resolves with the API key and a `client` that uses it. It honours `Retry-After`, and rejects on `410 claim_expired`, `409 api_key_already_issued`, `TimeoutError` after `maxWaitMs` (default 15 minutes), or an aborted `signal`.
- `Adeli.collectAgentSignupApiKey({ signupId, signupToken })` polls once: 202 `{ status: 'pending' }` until the claim, then 200 `{ status: 'claimed', apiKey, organizationId, profileId, limits, nextSteps }` once. Polling faster than `pollIntervalSeconds` is 429 `slow_down`.
- `client.agentSignup` is gone. Use `Adeli.getAgentSignup({ signupId, signupToken })` and `Adeli.updateAgentSignup({ signupId, signupToken, body: { contactEmail } })`, which call `/api/v1/agent-signups/{signupId}` with the signup token as the bearer credential. `getAgentSignup` reports `{ status: 'claimed', organizationId, apiKeyCollected }` once claimed, and both answer `410 claim_expired` for an expired sign-up. The signup token is redacted from errors like an API key.
- `Identity` (from `client.getMe`) no longer has `claim`. `AgentSignupResult` is removed; new types are `AgentSignupCredentials`, `AgentSignupApiKeyResult`, `AgentSignupApiKey`, `AgentSignupPending`, `AgentSignupRequestOptions`, `WaitForAgentSignupApiKeyOptions` and `AgentSignupApiKeyWaitResult`.
- `client.ads.createAdLeadForm({ query: { accountId }, body })` creates a Meta lead form (instant form) on a Page; pass `form.id` as `leadFormId` to a lead-generation campaign. Meta can't edit a form afterwards. Never retried automatically.

Release this only after the matching Adeli API change is deployed: older SDKs call `/api/v1/agent-signup`, which the new API answers with 404.
