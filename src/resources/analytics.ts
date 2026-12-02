import type { ApiResponse, RequestOptions } from '../core/types.js';
import type { OperationQuery as JsonQuery, OperationSuccessBody as SuccessBody } from '../core/generated.js';
import type { Transport } from '../core/transport.js';
import { operations } from '../operations.js';

export type InstagramAccountInsightsQuery = JsonQuery<'getInstagramAccountInsights'>;
export type InstagramPostInsightsQuery = JsonQuery<'getInstagramPostInsights'>;
export type FacebookPageMetricsQuery = JsonQuery<'getFacebookPageMetrics'>;
export type TikTokAccountAnalyticsQuery = JsonQuery<'getTikTokAccountAnalytics'>;
export type TikTokAccountInsightsQuery = JsonQuery<'getTikTokAccountInsights'>;
export type TikTokVideoInsightsQuery = JsonQuery<'getTikTokVideoInsights'>;
export type YouTubeChannelInsightsQuery = JsonQuery<'getYouTubeChannelInsights'>;
export type YouTubeVideoInsightsQuery = JsonQuery<'getYouTubeVideoInsights'>;
export type LinkedInAccountInsightsQuery = JsonQuery<'getLinkedInAccountInsights'>;
export type LinkedInPostInsightsQuery = JsonQuery<'getLinkedInPostInsights'>;
export type ThreadsAccountInsightsQuery = JsonQuery<'getThreadsAccountInsights'>;
export type ThreadsPostInsightsQuery = JsonQuery<'getThreadsPostInsights'>;
export type InstagramAccountInsightsResponse = SuccessBody<'getInstagramAccountInsights'>;
export type InstagramPostInsightsResponse = SuccessBody<'getInstagramPostInsights'>;
/** One post's insights: metrics by media type, warnings for null metrics, and when Adeli read them. */
export type InstagramPostInsights = InstagramPostInsightsResponse['posts'][number];
export type FacebookPageMetricsResponse = SuccessBody<'getFacebookPageMetrics'>;
export type TikTokAccountAnalyticsResponse = SuccessBody<'getTikTokAccountAnalytics'>;
export type TikTokAccountInsightsResponse = SuccessBody<'getTikTokAccountInsights'>;
export type TikTokVideoInsightsResponse = SuccessBody<'getTikTokVideoInsights'>;
export type YouTubeChannelInsightsResponse = SuccessBody<'getYouTubeChannelInsights'>;
export type YouTubeVideoInsightsResponse = SuccessBody<'getYouTubeVideoInsights'>;
export type LinkedInAccountInsightsResponse = SuccessBody<'getLinkedInAccountInsights'>;
export type LinkedInPostInsightsResponse = SuccessBody<'getLinkedInPostInsights'>;
export type ThreadsAccountInsightsResponse = SuccessBody<'getThreadsAccountInsights'>;
export type ThreadsPostInsightsResponse = SuccessBody<'getThreadsPostInsights'>;

export class AnalyticsResource {
  constructor(private readonly transport: Transport) {}
  getInstagramAccountInsights(args: { readonly query: InstagramAccountInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<InstagramAccountInsightsResponse>> { return this.transport.request({ operation: operations.getInstagramAccountInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /**
   * Per-post Instagram insights from Adeli's store: up to 50 posts by `postIds`, or the newest
   * `limit` (up to 500) within `since`/`until`, paged with `nextUntil`. Reels add watch time.
   * `sync.status` says whether a background refresh is running; read again later rather than in a loop.
   */
  getInstagramPostInsights(args: { readonly query: InstagramPostInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<InstagramPostInsightsResponse>> { return this.transport.request({ operation: operations.getInstagramPostInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getFacebookPageMetrics(args: { readonly query?: FacebookPageMetricsQuery }, options: RequestOptions = {}): Promise<ApiResponse<FacebookPageMetricsResponse>> { return this.transport.request({ operation: operations.getFacebookPageMetrics, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getTikTokAccountAnalytics(args: { readonly query: TikTokAccountAnalyticsQuery }, options: RequestOptions = {}): Promise<ApiResponse<TikTokAccountAnalyticsResponse>> { return this.transport.request({ operation: operations.getTikTokAccountAnalytics, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getTikTokAccountInsights(args: { readonly query: TikTokAccountInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<TikTokAccountInsightsResponse>> { return this.transport.request({ operation: operations.getTikTokAccountInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getTikTokVideoInsights(args: { readonly query: TikTokVideoInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<TikTokVideoInsightsResponse>> { return this.transport.request({ operation: operations.getTikTokVideoInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getYouTubeChannelInsights(args: { readonly query: YouTubeChannelInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<YouTubeChannelInsightsResponse>> { return this.transport.request({ operation: operations.getYouTubeChannelInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getYouTubeVideoInsights(args: { readonly query: YouTubeVideoInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<YouTubeVideoInsightsResponse>> { return this.transport.request({ operation: operations.getYouTubeVideoInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** A LinkedIn Page's or personal profile's followers and daily series, from a snapshot Adeli refreshes at most every six hours. */
  getLinkedInAccountInsights(args: { readonly query: LinkedInAccountInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<LinkedInAccountInsightsResponse>> { return this.transport.request({ operation: operations.getLinkedInAccountInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Lifetime counters for up to five LinkedIn posts; a personal profile's posts must have been published through Adeli. */
  getLinkedInPostInsights(args: { readonly query: LinkedInPostInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<LinkedInPostInsightsResponse>> { return this.transport.request({ operation: operations.getLinkedInPostInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** A Threads account's followers, and its profile views and engagement for up to 90 days (default the last 30), read live from Threads. */
  getThreadsAccountInsights(args: { readonly query: ThreadsAccountInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<ThreadsAccountInsightsResponse>> { return this.transport.request({ operation: operations.getThreadsAccountInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Lifetime views, likes, replies, reposts, quotes and shares for up to 25 Threads posts, or the account's 25 newest. */
  getThreadsPostInsights(args: { readonly query: ThreadsPostInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<ThreadsPostInsightsResponse>> { return this.transport.request({ operation: operations.getThreadsPostInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
}
