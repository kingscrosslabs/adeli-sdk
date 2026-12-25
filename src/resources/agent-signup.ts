import type { OperationJsonBody as JsonBody, OperationSuccessBody as SuccessBody } from '../core/generated.js';

export type CreateAgentSignupBody = JsonBody<'createAgentSignup'>;
/** A started sign-up: its id, the signup token (shown once), the claim link for your user and how often to poll. No API key yet. */
export type AgentSignup = SuccessBody<'createAgentSignup'>;
/** An unclaimed sign-up's claim: the link to give your user, when it expires, and its contact email. */
export type AgentSignupClaim = AgentSignup['claim'];
/** The claim while unclaimed, or `{ status: 'claimed', organizationId, apiKeyCollected }` once a person has claimed it. */
export type AgentSignupStatus = SuccessBody<'getAgentSignup'>;
export type UpdateAgentSignupBody = JsonBody<'updateAgentSignup'>;
export type UpdatedAgentSignup = SuccessBody<'updateAgentSignup'>;
/** `{ status: 'pending', claim, pollIntervalSeconds }` (HTTP 202) until a person claims, then `{ status: 'claimed', apiKey, ... }` (HTTP 200) once. */
export type AgentSignupApiKeyResult = SuccessBody<'collectAgentSignupApiKey'>;
/** The one response that carries the workspace's API key. */
export type AgentSignupApiKey = Extract<AgentSignupApiKeyResult, { status: 'claimed' }>;
/** A sign-up nobody has claimed yet. */
export type AgentSignupPending = Extract<AgentSignupApiKeyResult, { status: 'pending' }>;
/** Names a sign-up and proves the caller started it. `signupToken` is sent as the bearer credential and redacted from errors. */
export interface AgentSignupCredentials {
  readonly signupId: string;
  readonly signupToken: string;
}
