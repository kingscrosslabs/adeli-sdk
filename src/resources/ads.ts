import type { ApiResponse, RequestOptions } from '../core/types.js';
import type { OperationJsonBody as JsonBody, OperationPath as Path, OperationQuery as JsonQuery, OperationSuccessBody as SuccessBody } from '../core/generated.js';
import type { Transport } from '../core/transport.js';
import { operations } from '../operations.js';

type IdempotentOptions = RequestOptions & { readonly idempotencyKey: string };
export type AdBusinessesQuery = JsonQuery<'listAdBusinesses'>;
export type ListAdBusinessesQuery = AdBusinessesQuery;
export type AdAccountsQuery = JsonQuery<'listAdAccounts'>;
export type ListAdAccountsQuery = AdAccountsQuery;
export type CreateAdAccountQuery = JsonQuery<'createAdAccount'>;
export type AdAccountQuery = JsonQuery<'getAdAccount'>;
export type AdTreeQuery = JsonQuery<'getAdTree'>;
export type AdInsightsQuery = JsonQuery<'getAdInsights'>;
export type AdLeadsQuery = JsonQuery<'listAdLeads'>;
export type ListAdLeadsQuery = AdLeadsQuery;
export type CreateCampaignQuery = JsonQuery<'createCampaign'>;
export type CreateAdAccountBody = JsonBody<'createAdAccount'>;
export type UpdateAdAccountBody = JsonBody<'updateAdAccount'>;
export type CreateCampaignBody = JsonBody<'createCampaign'>;
export type SetAdStatusBody = JsonBody<'setAdStatus'>;
export type AdAccountPath = Path<'getAdAccount'>;
export type UpdateAdAccountPath = Path<'updateAdAccount'>;
export type DeleteCampaignPath = Path<'deleteCampaign'>;
export type ListAdBusinessesResponse = SuccessBody<'listAdBusinesses'>;
export type ListAdAccountsResponse = SuccessBody<'listAdAccounts'>;
export type CreateAdAccountResponse = SuccessBody<'createAdAccount'>;
export type AdAccountResponse = SuccessBody<'getAdAccount'>;
export type AdTreeResponse = SuccessBody<'getAdTree'>;
export type AdInsightsResponse = SuccessBody<'getAdInsights'>;
export type AdLeadsResponse = SuccessBody<'listAdLeads'>;
export type CampaignResponse = SuccessBody<'createCampaign'>;
export type AdStatusResponse = SuccessBody<'setAdStatus'>;
/** A Meta ad set's name, budget, bid, dates or targeting; a TikTok ad group's, or LinkedIn campaign's, budget, end date or name. */
export type UpdateAdGroupPath = Path<'updateAdGroup'>;
export type UpdateAdGroupQuery = JsonQuery<'updateAdGroup'>;
export type UpdateAdGroupBody = JsonBody<'updateAdGroup'>;
export type AdGroupResponse = SuccessBody<'updateAdGroup'>;
/** Targeting options: Meta interests, behaviors, demographics, locations, languages; TikTok regions, languages, interests; LinkedIn locations, job functions, seniorities, industries, company sizes. */
export type AdTargetingQuery = JsonQuery<'listAdTargeting'>;
export type AdTargetingResponse = SuccessBody<'listAdTargeting'>;
/** TikTok Ads only: the brand identities an ad runs as. */
export type AdIdentitiesQuery = JsonQuery<'listAdIdentities'>;
export type AdIdentitiesResponse = SuccessBody<'listAdIdentities'>;
export type CreateAdIdentityQuery = JsonQuery<'createAdIdentity'>;
export type CreateAdIdentityBody = JsonBody<'createAdIdentity'>;
export type AdIdentityResponse = SuccessBody<'createAdIdentity'>;
/** Meta Ads only: a campaign's name, Advantage campaign budget, bid strategy or spend cap. */
export type UpdateCampaignPath = Path<'updateCampaign'>;
export type UpdateCampaignQuery = JsonQuery<'updateCampaign'>;
export type UpdateCampaignBody = JsonBody<'updateCampaign'>;
export type UpdateCampaignResponse = SuccessBody<'updateCampaign'>;
/** Meta Ads only: delete one ad set with its ads, or one ad. */
export type DeleteAdGroupPath = Path<'deleteAdGroup'>;
export type DeleteAdGroupQuery = JsonQuery<'deleteAdGroup'>;
export type DeleteAdPath = Path<'deleteAd'>;
export type DeleteAdQuery = JsonQuery<'deleteAd'>;
/** Meta Ads only: how many people a targeting spec reaches. Creates nothing. */
export type EstimateAdReachQuery = JsonQuery<'estimateAdReach'>;
export type EstimateAdReachBody = JsonBody<'estimateAdReach'>;
export type AdReachEstimateResponse = SuccessBody<'estimateAdReach'>;
/** Meta Ads only: the Instagram accounts an ad account can run ads as. */
export type AdInstagramAccountsQuery = JsonQuery<'listAdInstagramAccounts'>;
export type AdInstagramAccountsResponse = SuccessBody<'listAdInstagramAccounts'>;
/** Meta Ads only: an ad account's pixels (datasets), with when each last received an event. */
export type AdPixelsQuery = JsonQuery<'listAdPixels'>;
export type AdPixelsResponse = SuccessBody<'listAdPixels'>;
export type AdPixel = AdPixelsResponse['pixels'][number];
/** Meta Ads only: create a lead form (instant form) on a Page. Meta can't edit it afterwards, only archive it. */
export type CreateAdLeadFormQuery = JsonQuery<'createAdLeadForm'>;
export type CreateAdLeadFormBody = JsonBody<'createAdLeadForm'>;
export type CreateAdLeadFormResponse = SuccessBody<'createAdLeadForm'>;
/** Meta Ads only: create a pixel (dataset) on an ad account. */
export type CreateAdPixelQuery = JsonQuery<'createAdPixel'>;
export type CreateAdPixelBody = JsonBody<'createAdPixel'>;
export type CreateAdPixelResponse = SuccessBody<'createAdPixel'>;
/** Meta Ads only: Conversions API events for a pixel. Hashed-class `userData` keys must already be SHA-256 hex. */
export type SendAdEventsQuery = JsonQuery<'sendAdEvents'>;
export type SendAdEventsBody = JsonBody<'sendAdEvents'>;
export type AdConversionEvent = SendAdEventsBody['events'][number];
export type SendAdEventsResponse = SuccessBody<'sendAdEvents'>;
/** Meta Ads only: the Facebook Pages the connected user can run ads as; `isDefault` marks the Page the connection advertises as when `pageId` is left out. */
export type AdPagesQuery = JsonQuery<'listAdPages'>;
export type AdPagesResponse = SuccessBody<'listAdPages'>;
export type AdPage = AdPagesResponse['pages'][number];
/** Meta Ads only: rename an ad, change its copy, replace its creative or set its URL tags. A new creative sends the ad back to Meta's review, so `confirmReview: true` is required. */
export type UpdateAdPath = Path<'updateAd'>;
export type UpdateAdQuery = JsonQuery<'updateAd'>;
export type UpdateAdBody = JsonBody<'updateAd'>;
export type UpdateAdResponse = SuccessBody<'updateAd'>;
/** Meta Ads only: duplicate an ad, paused, into its own ad set or another. */
export type CopyAdPath = Path<'copyAd'>;
export type CopyAdQuery = JsonQuery<'copyAd'>;
export type CopyAdBody = JsonBody<'copyAd'>;
export type CopyAdResponse = SuccessBody<'copyAd'>;

function requiredIdempotency(options: IdempotentOptions | undefined): string {
  const key = options?.idempotencyKey;
  if (typeof key !== 'string' || key.trim() === '' || /[\u0000-\u001f\u007f\r\n]/.test(key)) throw new TypeError('idempotencyKey must be a nonblank valid HTTP header value');
  return key;
}

export class AdsResource {
  constructor(private readonly transport: Transport) {}
  listAdBusinesses(args: { readonly query?: AdBusinessesQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<ListAdBusinessesResponse>> { return this.transport.request({ operation: operations.listAdBusinesses, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdAccounts(args: { readonly query?: AdAccountsQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<ListAdAccountsResponse>> { return this.transport.request({ operation: operations.listAdAccounts, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  createAdAccount(args: { readonly query?: CreateAdAccountQuery; readonly body: CreateAdAccountBody }, options: IdempotentOptions): Promise<ApiResponse<CreateAdAccountResponse>> {
    const idempotencyKey = requiredIdempotency(options);
    return this.transport.request({ operation: operations.createAdAccount, query: args.query, body: args.body, idempotencyKey, signal: options?.signal, timeoutMs: options?.timeoutMs });
  }
  getAdAccount(args: { readonly path: AdAccountPath; readonly query?: AdAccountQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdAccountResponse>> { return this.transport.request({ operation: operations.getAdAccount, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  updateAdAccount(args: { readonly path: UpdateAdAccountPath; readonly query?: AdAccountQuery; readonly body: UpdateAdAccountBody }, options: RequestOptions = {}): Promise<ApiResponse<AdAccountResponse>> { return this.transport.request({ operation: operations.updateAdAccount, path: args.path, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getAdTree(args: { readonly query: AdTreeQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdTreeResponse>> { return this.transport.request({ operation: operations.getAdTree, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  getAdInsights(args: { readonly query: AdInsightsQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdInsightsResponse>> { return this.transport.request({ operation: operations.getAdInsights, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdLeads(args: { readonly query?: AdLeadsQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<AdLeadsResponse>> { return this.transport.request({ operation: operations.listAdLeads, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Creates a real instant form on the Page; pass `form.id` as `leadFormId` to a lead campaign. Never retried automatically. */
  createAdLeadForm(args: { readonly query?: CreateAdLeadFormQuery; readonly body: CreateAdLeadFormBody }, options: RequestOptions = {}): Promise<ApiResponse<CreateAdLeadFormResponse>> { return this.transport.request({ operation: operations.createAdLeadForm, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  createCampaign(args: { readonly query?: CreateCampaignQuery; readonly body: CreateCampaignBody }, options: IdempotentOptions): Promise<ApiResponse<CampaignResponse>> {
    const idempotencyKey = requiredIdempotency(options);
    return this.transport.request({ operation: operations.createCampaign, query: args.query, body: args.body, idempotencyKey, signal: options?.signal, timeoutMs: options?.timeoutMs });
  }
  deleteCampaign(args: { readonly path: DeleteCampaignPath; readonly query: JsonQuery<'deleteCampaign'> }, options: RequestOptions = {}): Promise<ApiResponse<undefined>> { return this.transport.request({ operation: operations.deleteCampaign, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  setAdStatus(args: { readonly query?: JsonQuery<'setAdStatus'>; readonly body: SetAdStatusBody }, options: RequestOptions = {}): Promise<ApiResponse<AdStatusResponse>> { return this.transport.request({ operation: operations.setAdStatus, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  updateAdGroup(args: { readonly path: UpdateAdGroupPath; readonly query?: UpdateAdGroupQuery; readonly body: UpdateAdGroupBody }, options: RequestOptions = {}): Promise<ApiResponse<AdGroupResponse>> { return this.transport.request({ operation: operations.updateAdGroup, path: args.path, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdTargeting(args: { readonly query: AdTargetingQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdTargetingResponse>> { return this.transport.request({ operation: operations.listAdTargeting, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdIdentities(args: { readonly query: AdIdentitiesQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdIdentitiesResponse>> { return this.transport.request({ operation: operations.listAdIdentities, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  createAdIdentity(args: { readonly query?: CreateAdIdentityQuery; readonly body: CreateAdIdentityBody }, options: RequestOptions = {}): Promise<ApiResponse<AdIdentityResponse>> { return this.transport.request({ operation: operations.createAdIdentity, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  updateCampaign(args: { readonly path: UpdateCampaignPath; readonly query?: UpdateCampaignQuery; readonly body: UpdateCampaignBody }, options: RequestOptions = {}): Promise<ApiResponse<UpdateCampaignResponse>> { return this.transport.request({ operation: operations.updateCampaign, path: args.path, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  deleteAdGroup(args: { readonly path: DeleteAdGroupPath; readonly query: DeleteAdGroupQuery }, options: RequestOptions = {}): Promise<ApiResponse<undefined>> { return this.transport.request({ operation: operations.deleteAdGroup, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  deleteAd(args: { readonly path: DeleteAdPath; readonly query: DeleteAdQuery }, options: RequestOptions = {}): Promise<ApiResponse<undefined>> { return this.transport.request({ operation: operations.deleteAd, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  estimateAdReach(args: { readonly query?: EstimateAdReachQuery; readonly body: EstimateAdReachBody }, options: RequestOptions = {}): Promise<ApiResponse<AdReachEstimateResponse>> { return this.transport.request({ operation: operations.estimateAdReach, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdInstagramAccounts(args: { readonly query: AdInstagramAccountsQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdInstagramAccountsResponse>> { return this.transport.request({ operation: operations.listAdInstagramAccounts, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdPixels(args: { readonly query: AdPixelsQuery }, options: RequestOptions = {}): Promise<ApiResponse<AdPixelsResponse>> { return this.transport.request({ operation: operations.listAdPixels, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Creates a real pixel on the ad account. Never retried automatically. */
  createAdPixel(args: { readonly query?: CreateAdPixelQuery; readonly body: CreateAdPixelBody }, options: RequestOptions = {}): Promise<ApiResponse<CreateAdPixelResponse>> { return this.transport.request({ operation: operations.createAdPixel, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Forwards 1–1,000 events to Meta's Conversions API. Never retried automatically; pass `eventId` so Meta deduplicates a resend. */
  sendAdEvents(args: { readonly query?: SendAdEventsQuery; readonly body: SendAdEventsBody }, options: RequestOptions = {}): Promise<ApiResponse<SendAdEventsResponse>> { return this.transport.request({ operation: operations.sendAdEvents, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  listAdPages(args: { readonly query?: AdPagesQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<AdPagesResponse>> { return this.transport.request({ operation: operations.listAdPages, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Never retried automatically. */
  updateAd(args: { readonly path: UpdateAdPath; readonly query?: UpdateAdQuery; readonly body: UpdateAdBody }, options: RequestOptions = {}): Promise<ApiResponse<UpdateAdResponse>> { return this.transport.request({ operation: operations.updateAd, path: args.path, query: args.query, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs }); }
  /** Creates a paused copy. A repeat with the same `idempotencyKey` replays the first copy. */
  copyAd(args: { readonly path: CopyAdPath; readonly query?: CopyAdQuery; readonly body: CopyAdBody }, options: IdempotentOptions): Promise<ApiResponse<CopyAdResponse>> {
    const idempotencyKey = requiredIdempotency(options);
    return this.transport.request({ operation: operations.copyAd, path: args.path, query: args.query, body: args.body, idempotencyKey, signal: options?.signal, timeoutMs: options?.timeoutMs });
  }
}
