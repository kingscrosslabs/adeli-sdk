---
'@adeli/sdk': minor
---

Agent sign-up.

- `Adeli.createAgentSignup({ body })` creates a Free workspace with no account and no API key. Every body field is optional: the person accepts the Terms of Service when they claim the workspace, and `termsAccepted: true` is still accepted. It returns the new key (shown once), a claim link for the agent's user, and a `client` already configured with the key. It is never retried.
- `client.agentSignup.getAgentSignup()` returns whether the workspace has been claimed, and its claim link if not. `client.agentSignup.updateAgentSignup({ body: { contactEmail } })` sets the contact email and emails it the claim link.
- `getMe` returns `claim` while an agent-made workspace is unclaimed.
