import { resolveConfig } from './core/config.js';
import type { ApiResponse, ClientOptions, RequestOptions } from './core/types.js';
import { Transport } from './core/transport.js';
import { AccountsResource } from './resources/accounts.js';
import { ProfilesResource, type PublicPlatform } from './resources/profiles.js';
import { operations } from './operations.js';
import { PostsResource } from './resources/posts.js';
import { PublicationsResource } from './resources/publications.js';
import { CommentsResource } from './resources/comments.js';
import { MessagesResource } from './resources/messages.js';
import { AnalyticsResource } from './resources/analytics.js';
import { AdsResource } from './resources/ads.js';
import { UsageResource } from './resources/usage.js';
import { WebhooksResource } from './resources/webhooks.js';
import { AgentSignupResource, type AgentSignup, type AgentSignupClaim, type CreateAgentSignupBody } from './resources/agent-signup.js';

/** Wire alias for the object serialized by apps/web/lib/public-api/me.ts. */
export interface Identity {
  readonly message: string;
  readonly you: {
    readonly name: string | null;
    readonly organization: string | null;
    readonly profile: { readonly id: string; readonly name: string };
  };
  readonly apiKey: { readonly label: string | null; readonly prefix: string; readonly createdAt: string };
  readonly accountsConnected: readonly { readonly accountId: string; readonly platform: PublicPlatform; readonly username: string | null }[];
  /** Present only while the workspace was created by an agent and no person has claimed it yet. */
  readonly claim?: AgentSignupClaim;
  readonly docs: string;
}
export interface GetMeQuery { readonly profileId?: string; }
/**
 * Client options for `Adeli.createAgentSignup`, which needs no API key, plus per-call options.
 * `idempotencyKey` (a random UUID) makes a retry safe: the same key and body within 24 hours
 * return the first sign-up, with the same API key, instead of creating another.
 */
export type AgentSignupOptions = Omit<ClientOptions, 'apiKey'> & RequestOptions & { readonly idempotencyKey?: string };
/** The sign-up response, plus a client already configured with the new workspace's API key. */
export interface AgentSignupResult extends ApiResponse<AgentSignup> {
  readonly client: Adeli;
}

export class Adeli {
  readonly profiles: ProfilesResource;
  readonly accounts: AccountsResource;
  readonly posts: PostsResource;
  readonly publications: PublicationsResource;
  readonly comments: CommentsResource;
  readonly messages: MessagesResource;
  readonly analytics: AnalyticsResource;
  readonly ads: AdsResource;
  readonly usage: UsageResource;
  readonly webhooks: WebhooksResource;
  readonly agentSignup: AgentSignupResource;
  private readonly transport: Transport;
  constructor(options: ClientOptions = {}) {
    this.transport = new Transport(resolveConfig(options));
    this.profiles = new ProfilesResource(this.transport);
    this.accounts = new AccountsResource(this.transport);
    this.posts = new PostsResource(this.transport);
    this.publications = new PublicationsResource(this.transport);
    this.comments = new CommentsResource(this.transport);
    this.messages = new MessagesResource(this.transport);
    this.analytics = new AnalyticsResource(this.transport);
    this.ads = new AdsResource(this.transport);
    this.usage = new UsageResource(this.transport);
    this.webhooks = new WebhooksResource(this.transport);
    this.agentSignup = new AgentSignupResource(this.transport);
  }
  /**
   * Signs an agent up with no account and no API key: creates a Free workspace and returns its API
   * key (shown once) and a claim link to give your user. `client` is ready to use with that key.
   * Pass `contactEmail` if your user gave you one; it is used only to send them the claim link and one
   * reminder. Each network can create 30 workspaces in 24 hours (429 `agent_signup_limit`). Never retried
   * automatically: to retry after a lost response, call again with the same `idempotencyKey`.
   */
  static async createAgentSignup(args: { readonly body: CreateAgentSignupBody }, options: AgentSignupOptions = {}): Promise<AgentSignupResult> {
    const { signal, idempotencyKey, ...clientOptions } = options;
    const transport = new Transport(resolveConfig(clientOptions, 'anonymous'));
    const response = await transport.request<AgentSignup>({ operation: operations.createAgentSignup, body: args.body, idempotencyKey, signal, timeoutMs: options.timeoutMs });
    return { ...response, client: new Adeli({ ...clientOptions, apiKey: response.data.apiKey }) };
  }
  /** Do not serialize client internals or its API key. */
  toJSON(): Record<string, never> { return {}; }
  getMe(args: { readonly query?: GetMeQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<Identity>> {
    return this.transport.request({ operation: operations.getMe, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
}
