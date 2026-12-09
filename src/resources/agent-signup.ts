import type { ApiResponse, RequestOptions } from '../core/types.js';
import type { OperationJsonBody as JsonBody, OperationSuccessBody as SuccessBody } from '../core/generated.js';
import type { Transport } from '../core/transport.js';
import { operations } from '../operations.js';

export type CreateAgentSignupBody = JsonBody<'createAgentSignup'>;
/** The new workspace: its API key (shown once), ids, claim, Free plan limits and next steps. */
export type AgentSignup = SuccessBody<'createAgentSignup'>;
/** An unclaimed workspace's claim: the link to give your user, when the workspace expires, and its contact email. */
export type AgentSignupClaim = AgentSignup['claim'];
/** The claim while unclaimed, or `{ status: 'claimed' }` once a person owns the workspace. */
export type AgentSignupStatus = SuccessBody<'getAgentSignup'>;
export type UpdateAgentSignupBody = JsonBody<'updateAgentSignup'>;
export type UpdatedAgentSignup = SuccessBody<'updateAgentSignup'>;

/**
 * The claim on a workspace an agent created with `Adeli.createAgentSignup`. A workspace a
 * person made answers 404 `not_found`.
 */
export class AgentSignupResource {
  constructor(private readonly transport: Transport) {}
  /** Whether a person has claimed the workspace yet, and its claim link if not. */
  getAgentSignup(_args: Record<never, never> = {}, options: RequestOptions = {}): Promise<ApiResponse<AgentSignupStatus>> {
    return this.transport.request({ operation: operations.getAgentSignup, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** Sets or replaces the contact email and emails it the claim link. A claimed workspace answers 409 `already_claimed`. */
  updateAgentSignup(args: { readonly body: UpdateAgentSignupBody }, options: RequestOptions = {}): Promise<ApiResponse<UpdatedAgentSignup>> {
    return this.transport.request({ operation: operations.updateAgentSignup, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs });
  }
}
