import { resolveConfig } from './core/config.js';
import { isRepresentableTimerDuration, MAX_TIMER_DURATION_MS } from './core/duration.js';
import { RateLimitError, TimeoutError } from './core/errors.js';
import { parseRetryAfter, sleepWithSignal } from './core/retry.js';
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
import type { AgentSignup, AgentSignupApiKey, AgentSignupApiKeyResult, AgentSignupCredentials, AgentSignupStatus, CreateAgentSignupBody, UpdateAgentSignupBody, UpdatedAgentSignup } from './resources/agent-signup.js';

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
  readonly docs: string;
}
export interface GetMeQuery { readonly profileId?: string; }
/**
 * Client options for the agent sign-up calls, which take no API key (an `ADELI_API_KEY` in the
 * environment is ignored), plus per-call options.
 */
export type AgentSignupRequestOptions = Omit<ClientOptions, 'apiKey'> & RequestOptions;
/**
 * Options for `Adeli.createAgentSignup`. `idempotencyKey` (a random UUID) makes a retry safe: the
 * same key and body within 24 hours return the first sign-up, with the same signup token, instead of
 * starting another.
 */
export type AgentSignupOptions = AgentSignupRequestOptions & { readonly idempotencyKey?: string };
/** Options for `Adeli.waitForAgentSignupApiKey`. `timeoutMs` and `signal` apply to each poll; `signal` also stops the wait. */
export type WaitForAgentSignupApiKeyOptions = AgentSignupRequestOptions & {
  /** How long to wait for a person to claim the sign-up before rejecting with `TimeoutError`. Defaults to 15 minutes. */
  readonly maxWaitMs?: number;
  /** Seconds between polls until the API answers with its own interval. Defaults to 5; pass the sign-up's `pollIntervalSeconds`. */
  readonly pollIntervalSeconds?: number;
};
/** The claimed sign-up's API key response, plus a client already configured with that key. */
export interface AgentSignupApiKeyWaitResult extends ApiResponse<AgentSignupApiKey> {
  readonly client: Adeli;
}

const DEFAULT_AGENT_SIGNUP_WAIT_MS = 15 * 60_000;
const DEFAULT_AGENT_SIGNUP_POLL_SECONDS = 5;

/** The client configuration in agent sign-up options, without the per-call `signal`. */
function signupClientOptions(options: AgentSignupRequestOptions): Omit<ClientOptions, 'apiKey'> {
  return { baseURL: options.baseURL, timeoutMs: options.timeoutMs, maxRetries: options.maxRetries, fetch: options.fetch };
}
function signupTransport(options: AgentSignupRequestOptions): Transport {
  return new Transport(resolveConfig(signupClientOptions(options), 'anonymous'));
}
function signupPath(args: AgentSignupCredentials): { readonly signupId: string } { return { signupId: args.signupId }; }
function seconds(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value * 1_000 : undefined;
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
  }
  /**
   * Starts an agent sign-up with no account and no API key. It returns a claim link to give your
   * user and a `signupToken` (shown once) for the follow-up calls; it creates no workspace and no
   * API key. Once your user claims the sign-up, collect the key with `Adeli.waitForAgentSignupApiKey`
   * or `Adeli.collectAgentSignupApiKey`. Pass `contactEmail` if your user gave you one; it is used
   * only to send them the claim link and one reminder. Each network can start 30 sign-ups in 24 hours
   * (429 `agent_signup_limit`). Never retried automatically: to retry after a lost response, call
   * again with the same `idempotencyKey`.
   */
  static async createAgentSignup(args: { readonly body: CreateAgentSignupBody }, options: AgentSignupOptions = {}): Promise<ApiResponse<AgentSignup>> {
    const { idempotencyKey, ...requestOptions } = options;
    const transport = signupTransport(requestOptions);
    return transport.request<AgentSignup>({ operation: operations.createAgentSignup, body: args.body, idempotencyKey, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** Whether a person has claimed the sign-up, and its claim link if not. An expired sign-up answers 410 `claim_expired`. */
  static async getAgentSignup(args: AgentSignupCredentials, options: AgentSignupRequestOptions = {}): Promise<ApiResponse<AgentSignupStatus>> {
    const transport = signupTransport(options);
    return transport.request<AgentSignupStatus>({ operation: operations.getAgentSignup, path: signupPath(args), bearerToken: args.signupToken, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** Sets or replaces the contact email and emails it the claim link. 409 `already_claimed` once claimed, 410 `claim_expired` once expired. */
  static async updateAgentSignup(args: AgentSignupCredentials & { readonly body: UpdateAgentSignupBody }, options: AgentSignupRequestOptions = {}): Promise<ApiResponse<UpdatedAgentSignup>> {
    const transport = signupTransport(options);
    return transport.request<UpdatedAgentSignup>({ operation: operations.updateAgentSignup, path: signupPath(args), body: args.body, bearerToken: args.signupToken, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Polls once for the API key. Answers 202 `{ status: 'pending' }` until a person claims the sign-up,
   * then 200 `{ status: 'claimed', apiKey }` once; after that 409 `api_key_already_issued`. Polling
   * sooner than `pollIntervalSeconds` answers 429 `slow_down`. Never retried automatically.
   */
  static async collectAgentSignupApiKey(args: AgentSignupCredentials, options: AgentSignupRequestOptions = {}): Promise<ApiResponse<AgentSignupApiKeyResult>> {
    const transport = signupTransport(options);
    return transport.request<AgentSignupApiKeyResult>({ operation: operations.collectAgentSignupApiKey, path: signupPath(args), bearerToken: args.signupToken, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Polls `collectAgentSignupApiKey` until a person claims the sign-up, at the interval the API asks
   * for (honouring `Retry-After` on 202 and 429), and resolves with the API key and a client that uses
   * it. Rejects on 410 `claim_expired`, 409 `api_key_already_issued` and any other error, with
   * `TimeoutError` after `maxWaitMs`, and with `CancellationError` when `signal` aborts.
   */
  static async waitForAgentSignupApiKey(args: AgentSignupCredentials, options: WaitForAgentSignupApiKeyOptions = {}): Promise<AgentSignupApiKeyWaitResult> {
    const { maxWaitMs = DEFAULT_AGENT_SIGNUP_WAIT_MS, pollIntervalSeconds = DEFAULT_AGENT_SIGNUP_POLL_SECONDS, ...requestOptions } = options;
    if (!isRepresentableTimerDuration(maxWaitMs)) throw new RangeError(`maxWaitMs must be a positive finite number no greater than ${MAX_TIMER_DURATION_MS}ms`);
    if (seconds(pollIntervalSeconds) === undefined || !isRepresentableTimerDuration(pollIntervalSeconds * 1_000)) throw new RangeError('pollIntervalSeconds must be a positive finite number');
    const signal = options.signal ?? new AbortController().signal;
    const deadline = Date.now() + maxWaitMs;
    let intervalMs = pollIntervalSeconds * 1_000;
    while (true) {
      let delayMs: number;
      try {
        const response = await Adeli.collectAgentSignupApiKey(args, requestOptions);
        if (response.data.status === 'claimed') {
          const claimed = response as ApiResponse<AgentSignupApiKey>;
          return { ...claimed, client: new Adeli({ ...signupClientOptions(requestOptions), apiKey: claimed.data.apiKey }) };
        }
        intervalMs = seconds(response.data.pollIntervalSeconds) || intervalMs;
        delayMs = Math.max(intervalMs, parseRetryAfter(response.headers.get('retry-after')) ?? 0);
      } catch (error) {
        if (!(error instanceof RateLimitError)) throw error;
        const details = error.details as { retryAfterSeconds?: unknown } | null | undefined;
        delayMs = parseRetryAfter(error.headers.get('retry-after')) ?? seconds(details?.retryAfterSeconds) ?? intervalMs;
      }
      if (Date.now() + delayMs >= deadline) throw new TimeoutError(`The agent sign-up was not claimed within ${maxWaitMs}ms`);
      await sleepWithSignal(delayMs, signal);
    }
  }
  /** Do not serialize client internals or its API key. */
  toJSON(): Record<string, never> { return {}; }
  getMe(args: { readonly query?: GetMeQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<Identity>> {
    return this.transport.request({ operation: operations.getMe, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
}
