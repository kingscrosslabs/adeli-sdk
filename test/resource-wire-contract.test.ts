import { readFileSync } from 'node:fs';
import * as Ajv2020Module from '@redocly/ajv/dist/2020.js';
import type { ApiResponse, RequestOptions } from '../src/index.js';
import { Adeli, AuthenticationError, CancellationError, ConfigurationError, RateLimitError, TimeoutError } from '../src/index.js';

/**
 * Wire fixtures mirror the approved public API response schemas and handler
 * contract matrix in adeli/apps/web/lib/public-api/response-schemas.ts and
 * adeli/apps/web/test/public-api-handler-contract.ts. They are intentionally
 * not derived from SDK metadata; the test proves the SDK returns these bytes.
 */
const id = '00000000-0000-0000-0000-000000000001';
const baseURL = 'http://localhost:3210';
const key = 'wire-key';
const post = { id: 'post-1', platform: 'x', accountId: id, profileId: id, providerId: 'provider-1', caption: null, media: [{ type: 'image', url: null, thumbnailUrl: null }], permalink: null, engagement: { likes: 1, comments: null, shares: 0, views: null, reach: null }, publishedAt: null };
const account = { id, accountId: id, profileId: id, platform: 'x', providerId: null, displayName: null, displayIdentifier: '@wire', connectionStatus: 'connected', grantedPermissions: ['read'], recommendedPermissions: [{ code: 'inbox', label: 'Inbox' }], missingRecommendedPermissions: [], capabilities: { analytics: false, inbox: true }, capabilityRequirements: {}, reconnect: { action: 'restart_oauth', method: 'POST', href: null, provider: 'x' } };
const profile = { id, name: 'Default', externalId: null, metadata: {}, isDefault: true, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-02T00:00:00.000Z' };
const comment = { id: 'comment-1', mediaId: 'media-1', parentId: null, authorName: 'Author', authorFullName: null, authorHandle: '@author', avatarUrl: null, profileUrl: null, body: 'hello', likeCount: 0, isCreator: false, isHidden: false, createdAt: '2025-01-01T00:00:00.000Z', authorId: 'author-1', liked: false, replyCount: 0, deletable: true };
const message = { id: 'message-1', providerId: null, platform: 'facebook', accountId: id, profileId: id, direction: 'outbound', type: 'text', recipient: 'recipient', sender: null, body: 'hello', status: 'sent', occurredAt: '2025-01-01T00:00:00.000Z', createdAt: '2025-01-01T00:00:00.000Z', conversationKey: 'facebook:recipient', story: null, attachments: [] };
const attachment = { type: 'reel', url: 'https://cdn.example/reel.mp4', title: 'Sunset', mediaId: '18000000000000001' };
const webhook = { id: 'webhook-1', profileId: id, url: 'https://hooks.example/adeli', events: ['comment.created', 'message.postback', 'message.created'], platform: 'instagram', status: 'active', createdAt: '2025-01-01T00:00:00.000Z' };
const publication = { id, profileId: id, status: 'partial', progress: 1, statusUrl: `/api/v1/publications/${id}`, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:01:00.000Z', completedAt: '2025-01-01T00:01:00.000Z', targets: [
  { id: '00000000-0000-0000-0000-000000000002', platform: 'x', accountId: id, status: 'published', attempts: 1, result: post, error: null },
  { id: '00000000-0000-0000-0000-000000000003', platform: 'tiktok', accountId: id, status: 'failed', attempts: 1, result: null, error: { code: 'provider_error', message: 'TikTok rejected the video' } },
] };
const unclaimed = { status: 'unclaimed', url: 'https://app.tryadeli.com/claim/token', expiresAt: '2026-01-08T00:00:00.000Z', contactEmail: null, emailed: false };
const signupToken = 'ast_wire_signup_token';
const signupLimits = { plan: 'free', profiles: 1, posts: 10, comments: 100, messages: 100 };
const leadFormBody = { name: 'Quote request', questions: [{ type: 'FULL_NAME' as const }, { type: 'EMAIL' as const }], privacyPolicy: { url: 'https://shop.example/privacy' }, thankYouPage: { title: 'Thanks', body: 'We will be in touch', buttonType: 'VIEW_WEBSITE' as const, buttonText: 'Visit', websiteUrl: 'https://shop.example' } };
const errorRecord = { platform: 'x', accountId: id, code: 'permission_required', message: 'permission required', details: { missing: ['read'] } };

type ContractDocument = { paths: Record<string, Record<string, { operationId?: string; responses?: Record<string, { content?: Record<string, { schema?: unknown }> }> }>> };
const contract = JSON.parse(readFileSync('openapi/adeli.openapi.json', 'utf8')) as ContractDocument;
type ValidationFunction = ((value: unknown) => boolean) & { errors?: unknown[] | null };
type JsonValidator = {
  addSchema(schema: unknown, id: string): void;
  compile(schema: unknown): ValidationFunction;
  errorsText(errors?: unknown[] | null): string;
};
type JsonValidatorConstructor = new (options?: Record<string, unknown>) => JsonValidator;
const validator = new (Ajv2020Module.default as unknown as JsonValidatorConstructor)({ strict: false, validateFormats: false });
validator.addSchema(contract, 'adeli-pinned-contract');
function pointerPart(value: string): string { return value.replaceAll('~', '~0').replaceAll('/', '~1'); }
function successStatuses(operationId: string): string[] {
  for (const methods of Object.values(contract.paths)) for (const operation of Object.values(methods)) {
    if (operation.operationId === operationId) return Object.keys(operation.responses ?? {}).filter((status) => /^2\d\d$/.test(status));
  }
  throw new Error(`missing OpenAPI operation ${operationId}`);
}
function declaredSuccessPairs(): Set<string> {
  const pairs = new Set<string>();
  for (const methods of Object.values(contract.paths)) for (const operation of Object.values(methods)) {
    for (const status of Object.keys(operation.responses ?? {}).filter((candidate) => /^2\d\d$/.test(candidate))) pairs.add(`${operation.operationId}:${status}`);
  }
  return pairs;
}
function validateSuccess(operationId: string, status: string, value: unknown): void {
  if (status === '204') { expect(value, `${operationId} ${status}`).toBeUndefined(); return; }
  let path: string | undefined;
  let method: string | undefined;
  for (const [candidatePath, methods] of Object.entries(contract.paths)) for (const [candidateMethod, operation] of Object.entries(methods)) {
    if (operation.operationId === operationId) { path = candidatePath; method = candidateMethod; }
  }
  if (path === undefined || method === undefined) throw new Error(`missing OpenAPI operation ${operationId}`);
  const schemaRef = `adeli-pinned-contract#/paths/${pointerPart(path)}/${method}/responses/${status}/content/application~1json/schema`;
  const validate = validator.compile({ $ref: schemaRef });
  expect(validate(value), `${operationId} ${status}: ${validator.errorsText(validate.errors)}`).toBe(true);
}

function wireResponse(operationId: string, _status?: string): unknown {
  switch (operationId) {
    case 'getMe': return { message: 'ok', you: { name: null, organization: 'Org', profile }, apiKey: { label: null, prefix: 'ade_', createdAt: profile.createdAt }, accountsConnected: [{ accountId: id, platform: 'x', username: null }], docs: 'https://docs.example' };
    case 'createAgentSignup': return { signupId: id, signupToken, claim: unclaimed, pollIntervalSeconds: 5, nextSteps: ['Give your user the claim link'], docs: 'https://www.tryadeli.com/docs/agent-signup' };
    case 'getAgentSignup': return { status: 'claimed', organizationId: 'org-1', apiKeyCollected: false };
    case 'collectAgentSignupApiKey': return _status === '202'
      ? { status: 'pending', claim: { status: 'unclaimed', url: unclaimed.url, expiresAt: unclaimed.expiresAt, contactEmail: null }, pollIntervalSeconds: 5 }
      : { status: 'claimed', apiKey: 'ade_new_key', organizationId: 'org-1', profileId: id, limits: signupLimits, nextSteps: ['Store the API key'] };
    case 'updateAgentSignup': return { ...unclaimed, contactEmail: 'owner@example.com', emailed: true };
    case 'listProfiles': return { profiles: [profile] };
    case 'createProfile': case 'getProfile': case 'updateProfile': return profile;
    case 'deleteProfile': return { id, deleted: true };
    case 'startConnection': case 'getConnection': return { id: 'connection-1', profileId: id, platform: 'youtube', status: 'pending_authorization', accountId: null, expiresAt: '2025-01-02T00:00:00.000Z', completedAt: null, error: null, authMethod: 'facebook_login', authUrl: 'https://provider.example/auth' };
    case 'listAccounts': case 'listProfileAccounts': return { status: 'partial', accounts: [account], errors: [errorRecord] };
    case 'getAccount': case 'updateAccount': return account;
    case 'disconnectAccount': return { id, disconnected: true, revocationFailed: false };
    case 'refreshAccounts': return { status: 'partial', accounts: [{ id, accountId: id, profileId: id, platform: 'youtube', refreshed: true, expiresAt: '2025-01-02T00:00:00.000Z' }], errors: [errorRecord] };
    case 'listPosts': return { status: 'partial', posts: [post], errors: [errorRecord], nextCursor: 'next-page' };
    case 'createMediaUploads': return { uploads: [{ clientId: '0', uploadId: 'staged', method: 'PUT', url: 'https://s3.example/0', headers: { 'content-type': 'video/mp4' }, expiresAt: '2026-10-26T12:00:00.000Z' }] };
    case 'createPost':
      if (_status === '201') return post;
      if (_status === '202') return { id: 'upload-1', platform: 'youtube', accountId: id, profileId: id, publishId: 'publish-1', videoId: 'video-1', permalink: 'https://youtube.example/video-1', status: 'ACCEPTED', requestedPrivacy: 'private', appliedPrivacy: 'private', privacyRestricted: false, publishAt: null, thumbnail: null, statusUrl: '/api/v1/posts/youtube/status', warnings: [] };
      return { id: 'thread-1', status: 'partial', platform: 'x', accountId: id, profileId: id, providerId: 'provider-1', permalink: 'https://social.example/post-1', posts: [{ index: 0, status: 'published', providerId: 'provider-1', url: 'https://social.example/post-1' }] };
    case 'createPublication': if (_status === '201') return { ...publication, status: 'scheduled', progress: 0, scheduledFor: '2026-11-13T12:30:00.000Z', timeZone: 'America/New_York', canceledAt: null, completedAt: null, targets: publication.targets.map((target) => ({ ...target, status: 'queued', attempts: 0, result: null, error: null })) };
      return _status === '200' ? publication : { ...publication, status: 'queued', progress: 0, completedAt: null, targets: publication.targets.map((target) => ({ ...target, status: 'queued', attempts: 0, result: null, error: null })) };
    case 'getPublication': return publication;
    case 'listPublications': return { publications: [{ ...publication, status: 'scheduled', progress: 0, scheduledFor: '2026-11-13T12:30:00.000Z', timeZone: 'America/New_York', canceledAt: null, completedAt: null }], nextCursor: 'next' };
    case 'updatePublication': return { ...publication, status: 'scheduled', progress: 0, scheduledFor: '2026-11-14T13:00:00.000Z', timeZone: 'America/New_York', canceledAt: null, completedAt: null };
    case 'cancelPublication': return { ...publication, status: 'canceled', progress: 0, canceledAt: '2026-11-10T15:20:00.000Z' };
    case 'publishPublication': return { ...publication, status: 'queued', progress: 0, completedAt: null };
    case 'retryPublication': return { ...publication, status: 'processing', progress: 0.5, completedAt: null, targets: [publication.targets[0], { ...publication.targets[1], status: 'queued', error: null }] };
    case 'uploadYouTubeVideo': return { id: 'upload-1', platform: 'youtube', accountId: id, profileId: id, publishId: 'publish-1', videoId: 'video-1', permalink: 'https://youtube.example/video-1', status: 'ACCEPTED', requestedPrivacy: 'private', appliedPrivacy: 'private', privacyRestricted: false, publishAt: null, thumbnail: null, statusUrl: '/api/v1/posts/youtube/status', warnings: [] };
    case 'deleteXPost': return { id: 'post-1', accountId: id, providerId: 'provider-1', deleted: true, platform: 'x' };
    case 'deleteBlueskyPost': return { id: 'post-1', accountId: id, providerId: 'provider-1', deleted: true, platform: 'bluesky' };
    case 'deleteThreadsPost': return { id: 'post-1', accountId: id, providerId: '18028', deleted: true, platform: 'threads' };
    case 'listInstagramStories': return { platform: 'instagram', accountId: id, profileId: id, stories: [{ id: '17900000000000002', mediaType: 'VIDEO', mediaProductType: 'STORY', mediaUrl: null, thumbnailUrl: 'https://cdn.test/cover.jpg', permalink: 'https://instagram.com/stories/acme/2', timestamp: '2026-11-10T09:05:00.000Z', expiresAt: '2026-11-11T09:05:00.000Z' }] };
    case 'getInstagramPostStatus': return { jobId: id, platform: 'instagram', accountId: id, profileId: id, status: 'processing', statusUrl: `/api/v1/posts/instagram/status?jobId=${id}&profileId=${id}` };
    case 'getFacebookPostStatus': return { platform: 'facebook', accountId: id, profileId: id, publishId: 'publish-1', status: 'READY', phase: null, permalink: null, failureReason: null };
    case 'getTikTokPostStatus': return { platform: 'tiktok', accountId: id, profileId: id, publishId: 'publish-1', status: 'processing', publicPostId: null, publicPostIds: [], failureReason: null, publiclyAvailable: null, source: 'provider' };
    case 'getTikTokCreatorInfo': return { platform: 'tiktok', accountId: id, profileId: id, creator: { nickname: null, privacyLevelOptions: ['PUBLIC_TO_EVERYONE'], commentDisabled: false, duetDisabled: false, stitchDisabled: false, maxVideoPostDurationSec: 60 } };
    case 'getYouTubeVideoStatus': return { platform: 'youtube', accountId: id, profileId: id, videoId: 'video-1', status: 'processing', uploadStatus: null, processingStatus: null, failureReason: null, privacyStatus: null, publishAt: null, permalink: null };
    case 'listComments': return { platform: 'youtube', accountId: id, profileId: id, postId: null, posts: [{ id: 'post-1', caption: null, thumbnailUrl: null, permalink: null, publishedAt: null, commentsCount: null, editable: false }], comments: [comment], nextCursor: null, complete: false, syncedAt: null };
    case 'createComment': return { platform: 'youtube', accountId: id, profileId: id, comment };
    case 'updateComment': return { platform: 'youtube', accountId: id, profileId: id, comment: { id: 'comment-1', hidden: false, liked: true } };
    case 'listMessages': return { status: 'partial', messages: [message, { ...message, id: 'message-2', direction: 'inbound', type: 'media', status: 'received', attachments: [attachment] }], errors: [errorRecord], nextCursor: 'older-page' };
    case 'sendMessage': return message;
    case 'sendInstagramMessage': return { ...message, platform: 'instagram', providerId: 'mid-1', type: 'buttons', recipient: 'igsid-1', sender: 'igsid-business', status: _status === '200' ? 'delivered' : 'sent' };
    case 'getMessageMedia': return { messageId: id, providerId: 'wamid.1', platform: 'whatsapp', accountId: id, profileId: id, attachments: [{ type: 'file', url: 'https://cdn.example/receipt.pdf', title: 'receipt.pdf', mediaId: 'wa-media-1' }] };
    case 'reactToMessage': return { messageId: id, providerId: 'mid-1', platform: 'instagram', accountId: id, profileId: id, action: 'react', reaction: '❤️' };
    case 'removeMessageReaction': return { messageId: id, providerId: 'mid-1', platform: 'instagram', accountId: id, profileId: id, action: 'unreact', reaction: null };
    case 'sendConversationAction': return { platform: 'facebook', accountId: id, profileId: id, conversationKey: 'facebook:2468', action: 'typing_on' };
    case 'getMessagingUser': return { platform: 'facebook', accountId: id, profileId: id, user: { id: '2468', username: null, name: 'Sam', avatarUrl: 'https://cdn.example/avatar.jpg' } };
    case 'getInstagramUser': return { platform: 'instagram', accountId: id, profileId: id, user: { id: '1796', username: 'maya.makes', name: null, followerCount: null, isFollowing: true, isFollowedByAccount: null } };
    case 'getInstagramConversation': return { platform: 'instagram', accountId: id, profileId: id, conversationId: 'conversation-1', messages: [{ id: 'mid-2', direction: 'inbound', fromId: '1796', text: 'Get the guide', createdAt: '2026-11-25T15:21:04.000Z' }, { id: 'mid-1', direction: 'outbound', fromId: 'igsid-business', text: null, createdAt: '2026-11-25T15:20:31.000Z' }] };
    case 'getInstagramAccountInsights': return { platform: 'instagram', accountId: id, profileId: id, insights: [{ name: 'reach', title: 'Reach', period: 'day', total_value: { value: 0 }, values: [{ value: 0, end_time: '2025-01-01T00:00:00.000Z' }] }], fetchedAt: profile.updatedAt };
    case 'getFacebookPageMetrics': return { platform: 'facebook', accountId: id, profileId: id, page: { id: 'page-1', name: null, username: null, category: null, link: null }, metrics: { followers: null, fans: 0, recentPosts: 0, recentPostLikes: 0, recentPostComments: 0, recentPostShares: 0 }, insights: null, insightsUnavailable: 'permission_missing', fetchedAt: profile.updatedAt };
    case 'getTikTokAccountAnalytics': return { platform: 'tiktok', accountId: id, profileId: id, profile: { openId: 'open', username: null, displayName: null, avatarUrl: null, profileDeepLink: null, bioDescription: null, isVerified: null, isBusinessAccount: null }, analytics: { followers: 0, following: null, likes: null, videos: null }, fetchedAt: profile.updatedAt };
    case 'getTikTokAccountInsights': return { platform: 'tiktok', accountId: id, profileId: id, isBusinessAccount: null, startDate: '2025-01-01', endDate: '2025-01-02', daily: [], audience: { ages: [], genders: [], countries: [], cities: [] }, fetchedAt: profile.updatedAt };
    case 'getTikTokVideoInsights': return { platform: 'tiktok', accountId: id, profileId: id, videos: [], fetchedAt: profile.updatedAt };
    case 'getInstagramPostInsights': return { platform: 'instagram', accountId: id, profileId: id, posts: [], notFound: [], nextUntil: null, sync: { status: 'fresh', lastSyncedAt: profile.updatedAt, pendingPosts: 0 } };
    case 'getYouTubeChannelInsights': return { platform: 'youtube', accountId: id, profileId: id, channel: { channelId: 'channel', title: 'Channel', handle: null, avatarUrl: null, subscribers: null, views: null, videos: null }, insights: { startDate: '2025-01-01', endDate: '2025-01-02', daily: [], topVideos: [], audience: { ageGender: [], countries: [] } }, fetchedAt: profile.updatedAt };
    case 'getLinkedInAccountInsights': return { platform: 'linkedin', accountId: id, profileId: id, targetType: 'organization', followers: 10, startDate: '2025-01-01', endDate: '2025-01-02', daily: [], unavailable: [], fetchedAt: profile.updatedAt, stale: false };
    case 'getLinkedInPostInsights': return { platform: 'linkedin', accountId: id, profileId: id, targetType: 'member', posts: [], fetchedAt: profile.updatedAt };
    case 'getThreadsAccountInsights': return { platform: 'threads', accountId: id, profileId: id, followers: 1234, startDate: '2025-01-01', endDate: '2025-01-30', totals: { views: 30, likes: 5, replies: 1, reposts: 0, quotes: 0, clicks: null }, daily: [{ date: '2025-01-01', views: 30 }], warnings: ['clicks unavailable'], fetchedAt: profile.updatedAt };
    case 'getThreadsPostInsights': return { platform: 'threads', accountId: id, profileId: id, posts: [{ postId: '17890001', mediaType: 'TEXT_POST', text: 'Hello', publishedAt: profile.updatedAt, permalink: null, metrics: { views: null, likes: 4, replies: 1, reposts: 0, quotes: 0, shares: null }, warnings: ['views unavailable', 'shares unavailable'] }], notFound: [], fetchedAt: profile.updatedAt };
    case 'getYouTubeVideoInsights': return { platform: 'youtube', accountId: id, profileId: id, insights: { startDate: '2025-01-01', endDate: '2025-01-02', videos: [] }, fetchedAt: profile.updatedAt };
    case 'listAdBusinesses': return { platform: 'meta_ads', accountId: id, profileId: id, businesses: [{ id: 'business-1', name: 'Business' }] };
    case 'listAdAccounts': return { platform: 'meta_ads', accountId: id, profileId: id, adAccounts: [], fetchedAt: profile.updatedAt };
    case 'createAdAccount': return { adAccount: { id: 'act_1' }, replayed: false };
    case 'getAdAccount': case 'updateAdAccount': return { platform: 'meta_ads', accountId: id, profileId: id, adAccount: { id: 'act_1', accountId: id, name: 'Ads', currency: null, timezoneName: null, accountStatus: null, minDailyBudget: null, businessId: null, businessName: null }, details: { id: 'act_1', currency: null, accountStatus: null, disableReason: null, spendCap: 0, amountSpent: 0, hasPaymentMethod: false } };
    case 'getAdTree': return { platform: 'meta_ads', accountId: id, profileId: id, adAccount: { id: 'act_1', accountId: id, name: 'Ads', currency: null, timezoneName: null, accountStatus: null, minDailyBudget: null, businessId: null, businessName: null }, campaigns: [], range: { since: '2025-01-01', until: '2025-01-02' }, fetchedAt: profile.updatedAt };
    case 'getAdInsights': return { platform: 'meta_ads', accountId: id, profileId: id, adAccountId: 'act_1', objectId: '1', points: [{ date: '2025-01-01', spend: 0, impressions: 0, clicks: 0, conversions: null }], range: { since: '2025-01-01', until: '2025-01-02' }, fetchedAt: profile.updatedAt };
    case 'listAdLeads': return { platform: 'meta_ads', accountId: id, profileId: id, forms: [{ id: 'form-1', name: 'Form', status: null, leadsCount: null, createdAt: null }], fetchedAt: profile.updatedAt };
    case 'createCampaign': return { campaign: { id, profileId: id, facebookConnectionId: null, metaAdsConnectionId: id, adAccountId: 'act_1', pageId: 'page-1', pagePostId: '1', source: 'page_post', objective: null, idempotencyKey: 'campaign-key', campaignId: null, adSetId: null, creativeId: null, adId: null, status: 'pending', failureReason: null, createdAt: profile.createdAt, updatedAt: profile.updatedAt }, objects: { campaignId: 'campaign', adSetId: 'set', creativeId: 'creative', adId: 'ad' }, preview: null, replayed: false };
    case 'deleteCampaign': return undefined;
    case 'setAdStatus': return { platform: 'meta_ads', accountId: id, objectId: '1', status: 'PAUSED' };
    case 'updateAdGroup': return { platform: 'tiktok_ads', accountId: id, adAccountId: '7000000001', adGroup: { adGroupId: '2', dailyBudget: 25 } };
    case 'listAdTargeting': return { platform: 'tiktok_ads', accountId: id, adAccountId: '7000000001', type: 'regions', options: [{ id: '6252001', name: 'United States', parentId: null, level: 'COUNTRY' }] };
    case 'listAdIdentities': return { platform: 'tiktok_ads', accountId: id, adAccountId: '7000000001', identities: [{ id: 'identity-1', type: 'CUSTOMIZED_USER', displayName: 'Brand', avatarUrl: null }] };
    case 'updateCampaign': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', campaign: { campaignId: '3', updated: ['spendCap'] } };
    case 'deleteAdGroup': return undefined;
    case 'deleteAd': return undefined;
    case 'estimateAdReach': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', estimate: { lower: 1000, upper: 2000, ready: true } };
    case 'listAdInstagramAccounts': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', instagramAccounts: [{ id: '1784', username: 'acme', avatarUrl: null }] };
    case 'listAdPixels': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', pixels: [{ id: '1234', name: 'Shop pixel', lastFiredTime: '2026-12-10T08:00:00.000Z', createdTime: '2026-01-01T00:00:00.000Z', unavailable: false }] };
    case 'createAdLeadForm': return { platform: 'meta_ads', accountId: id, profileId: id, pageId: '1234', form: { id: 'form-1', name: 'Quote request', status: 'ACTIVE', leadsCount: 0, createdAt: '2026-12-10T08:00:00.000Z' } };
    case 'createAdPixel': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', pixel: { id: '5678', name: 'New pixel' } };
    case 'sendAdEvents': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', pixelId: '1234', eventsReceived: 1, messages: [], fbtraceId: 'trace-1' };
    case 'listAdPages': return { platform: 'meta_ads', accountId: id, profileId: id, pages: [{ id: 'page-1', name: 'Shop', username: null, avatarUrl: null, canAdvertise: true, isDefault: true }], fetchedAt: profile.updatedAt };
    case 'updateAd': return { platform: 'meta_ads', accountId: id, adAccountId: 'act_1', adId: '4', updated: ['copy'], creativeId: 'creative-2', previousCreativeId: 'creative-1', effectiveStatus: 'PENDING_REVIEW' };
    case 'copyAd': return wireResponse('createCampaign');
    case 'createAdIdentity': return { platform: 'tiktok_ads', accountId: id, adAccountId: '7000000001', identity: { id: 'identity-1', type: 'CUSTOMIZED_USER', displayName: 'Brand', avatarUrl: null } };
    case 'listWebhooks': return { webhooks: [webhook] };
    case 'createWebhook': return { webhook, secret: 'whsec_created' };
    case 'testWebhook': return { eventId: 'evt_test_1', delivered: true, statusCode: 204, error: null };
    case 'getUsage': return { period: 'free', resetsAt: null, enforced: true, posts: { used: 3, limit: 10 }, messages: { used: 0, limit: 100 }, comments: { used: 0, limit: 100 } };
    case 'getXUsage': return { from: '2025-01-01T00:00:00.000Z', to: '2025-02-01T00:00:00.000Z', ratesAsOf: '2025-01-01', totalCostMicros: 0, operations: [{ operation: 'list_posts', resourceType: 'post', resourceCount: 1, costMicros: 0 }] };
    default: throw new Error(`fixture missing for ${operationId}`);
  }
}

type ExpectedBody = undefined | Record<string, unknown> | ((request: Request) => Promise<void>);
type WireCase = { id: string; call: (options: RequestOptions) => Promise<ApiResponse<unknown>>; method: string; path: string; query?: string; body?: ExpectedBody; status: number; response: unknown; idempotencyKey?: string; anonymous?: true; bearer?: string };

function jsonBody(body: Record<string, unknown>): ExpectedBody { return body; }
function requireRequest(value: Request | undefined, id: string): Request { if (value === undefined) throw new Error(`${id}: fetch was not called`); return value; }
// Request expectations are deliberately written independently of operations metadata; the registry is only a coverage allow-list.
test('all 97 registered operations preserve exact wire requests and response envelopes', async () => {
  let currentFixture: WireCase | undefined;
  let returnUnauthorized = false;
  const unauthorizedDetails = { reason: 'wire-contract', nested: { preserved: true } };
  const state: { request?: Request } = {};
  const clientFetch: typeof fetch = async (input, init) => {
    state.request = new Request(input, init);
    const fixture = currentFixture!;
    if (returnUnauthorized) return new Response(JSON.stringify({ error: { code: 'unauthorized', message: 'Unauthorized', details: unauthorizedDetails } }), { status: 401, headers: { 'content-type': 'application/json', 'x-error-fixture': fixture.id } });
    return fixture.status === 204 ? new Response(null, { status: 204, headers: { 'x-fixture': fixture.id } }) : new Response(JSON.stringify(fixture.response), { status: fixture.status, headers: { 'content-type': 'application/json', 'x-fixture': fixture.id } });
  };
  const client = new Adeli({ apiKey: key, baseURL, fetch: clientFetch });
  const cases: WireCase[] = [
    { id: 'getMe', call: (o) => client.getMe({ query: { profileId: id } }, o), method: 'GET', path: '/api/v1/me', query: `profileId=${id}`, status: 200, response: wireResponse('getMe') },
    { id: 'createAgentSignup', call: (o) => Adeli.createAgentSignup({ body: { agentName: 'Agent' } }, { ...o, baseURL, fetch: clientFetch }), method: 'POST', path: '/api/v1/agent-signups', body: jsonBody({ agentName: 'Agent' }), status: 201, response: wireResponse('createAgentSignup'), anonymous: true },
    { id: 'getAgentSignup', call: (o) => Adeli.getAgentSignup({ signupId: id, signupToken }, { ...o, baseURL, fetch: clientFetch }), method: 'GET', path: `/api/v1/agent-signups/${id}`, status: 200, response: wireResponse('getAgentSignup'), bearer: signupToken },
    { id: 'updateAgentSignup', call: (o) => Adeli.updateAgentSignup({ signupId: id, signupToken, body: { contactEmail: 'owner@example.com' } }, { ...o, baseURL, fetch: clientFetch }), method: 'PUT', path: `/api/v1/agent-signups/${id}`, body: jsonBody({ contactEmail: 'owner@example.com' }), status: 200, response: wireResponse('updateAgentSignup'), bearer: signupToken },
    { id: 'collectAgentSignupApiKey', call: (o) => Adeli.collectAgentSignupApiKey({ signupId: id, signupToken }, { ...o, baseURL, fetch: clientFetch }), method: 'POST', path: `/api/v1/agent-signups/${id}/api-key`, status: 200, response: wireResponse('collectAgentSignupApiKey', '200'), bearer: signupToken },
    { id: 'listProfiles', call: (o) => client.profiles.listProfiles({}, o), method: 'GET', path: '/api/v1/profiles', status: 200, response: wireResponse('listProfiles') },
    { id: 'createProfile', call: (o) => client.profiles.createProfile({ body: { name: 'p', externalId: null, metadata: {} } }, o), method: 'POST', path: '/api/v1/profiles', body: jsonBody({ name: 'p', externalId: null, metadata: {} }), status: 201, response: wireResponse('createProfile') },
    { id: 'getProfile', call: (o) => client.profiles.getProfile({ path: { profileId: 'profile/a' } }, o), method: 'GET', path: '/api/v1/profiles/profile%2Fa', status: 200, response: wireResponse('getProfile') },
    { id: 'updateProfile', call: (o) => client.profiles.updateProfile({ path: { profileId: id }, body: { name: 'p', externalId: null, metadata: {} } }, o), method: 'PUT', path: `/api/v1/profiles/${id}`, body: jsonBody({ name: 'p', externalId: null, metadata: {} }), status: 200, response: wireResponse('updateProfile') },
    { id: 'deleteProfile', call: (o) => client.profiles.deleteProfile({ path: { profileId: id } }, o), method: 'DELETE', path: `/api/v1/profiles/${id}`, status: 200, response: wireResponse('deleteProfile') },
    { id: 'startConnection', call: (o) => client.profiles.startConnection({ path: { profileId: id }, body: { platform: 'youtube', redirectUrl: 'https://app.example/callback' } }, o), method: 'POST', path: `/api/v1/profiles/${id}/connect`, body: jsonBody({ platform: 'youtube', redirectUrl: 'https://app.example/callback' }), status: 201, response: wireResponse('startConnection') },
    { id: 'getConnection', call: (o) => client.profiles.getConnection({ path: { profileId: id, connectionSessionId: 'session/a' } }, o), method: 'GET', path: `/api/v1/profiles/${id}/connect/session%2Fa`, status: 200, response: wireResponse('getConnection') },
    { id: 'listAccounts', call: (o) => client.accounts.listAccounts({ query: { platform: 'x', accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/accounts', query: `platform=x&accountId=${id}&profileId=${id}`, status: 207, response: wireResponse('listAccounts') },
    { id: 'listProfileAccounts', call: (o) => client.accounts.listProfileAccounts({ path: { profileId: id } }, o), method: 'GET', path: `/api/v1/profiles/${id}/accounts`, status: 200, response: wireResponse('listProfileAccounts') },
    { id: 'getAccount', call: (o) => client.accounts.getAccount({ path: { profileId: id, accountId: 'account/a' } }, o), method: 'GET', path: `/api/v1/profiles/${id}/accounts/account%2Fa`, status: 200, response: wireResponse('getAccount') },
    { id: 'updateAccount', call: (o) => client.accounts.updateAccount({ path: { profileId: id, accountId: id }, body: { xCapabilities: { analytics: false, inbox: true } } }, o), method: 'PATCH', path: `/api/v1/profiles/${id}/accounts/${id}`, body: jsonBody({ xCapabilities: { analytics: false, inbox: true } }), status: 200, response: wireResponse('updateAccount') },
    { id: 'disconnectAccount', call: (o) => client.accounts.disconnectAccount({ path: { profileId: id, accountId: id } }, o), method: 'DELETE', path: `/api/v1/profiles/${id}/accounts/${id}`, status: 200, response: wireResponse('disconnectAccount') },
    { id: 'refreshAccounts', call: (o) => client.accounts.refreshAccounts({ path: { profileId: id } }, o), method: 'POST', path: `/api/v1/profiles/${id}/accounts/refresh`, status: 207, response: wireResponse('refreshAccounts') },
    { id: 'listPosts', call: (o) => client.posts.listPosts({ query: { platform: 'x', accountId: id, profileId: id, limit: 10, cursor: 'c1' } }, o), method: 'GET', path: '/api/v1/posts', query: `platform=x&accountId=${id}&profileId=${id}&limit=10&cursor=c1`, status: 207, response: wireResponse('listPosts') },
    { id: 'createMediaUploads', call: (o) => client.posts.createMediaUploads({ body: { profileId: id, platform: 'youtube', files: [{ clientId: '0', purpose: 'post_media', contentType: 'video/mp4', size: 1 }] } }, o), method: 'POST', path: '/api/v1/media/uploads', body: jsonBody({ profileId: id, platform: 'youtube', files: [{ clientId: '0', purpose: 'post_media', contentType: 'video/mp4', size: 1 }] }), status: 201, response: wireResponse('createMediaUploads') },
    { id: 'createPost', call: (o) => client.posts.createPost({ body: { platform: 'x', accountId: id, text: 'hello', media: [{ url: 'https://media.example/a.jpg' }] } }, o), method: 'POST', path: '/api/v1/posts', body: jsonBody({ platform: 'x', accountId: id, text: 'hello', media: [{ url: 'https://media.example/a.jpg' }] }), status: 207, response: wireResponse('createPost') },
    { id: 'uploadYouTubeVideo', call: (o) => client.posts.uploadYouTubeVideo({ body: { platform: 'youtube', accountId: id, video: { upload_id: 'staged' }, title: 'v', privacy_status: 'private', made_for_kids: false } }, o), method: 'POST', path: '/api/v1/posts/youtube', body: jsonBody({ platform: 'youtube', accountId: id, video: { upload_id: 'staged' }, title: 'v', privacy_status: 'private', made_for_kids: false }), status: 202, response: wireResponse('uploadYouTubeVideo') },
    { id: 'deleteXPost', call: (o) => client.posts.deleteXPost({ path: { postId: 'post/a' }, query: { accountId: id, profileId: id } }, o), method: 'DELETE', path: '/api/v1/posts/x/post%2Fa', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('deleteXPost') },
    { id: 'deleteBlueskyPost', call: (o) => client.posts.deleteBlueskyPost({ path: { postId: id }, query: { accountId: id } }, o), method: 'DELETE', path: `/api/v1/posts/bluesky/${id}`, query: `accountId=${id}`, status: 200, response: wireResponse('deleteBlueskyPost') },
    { id: 'deleteThreadsPost', call: (o) => client.posts.deleteThreadsPost({ path: { postId: '18028' }, query: { accountId: id } }, o), method: 'DELETE', path: `/api/v1/posts/threads/18028`, query: `accountId=${id}`, status: 200, response: wireResponse('deleteThreadsPost') },
    { id: 'getInstagramPostStatus', call: (o) => client.posts.getInstagramPostStatus({ query: { jobId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/posts/instagram/status', query: `jobId=${id}&profileId=${id}`, status: 200, response: wireResponse('getInstagramPostStatus') },
    { id: 'listInstagramStories', call: (o) => client.posts.listInstagramStories({ query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/posts/instagram/stories', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('listInstagramStories') },
    { id: 'getFacebookPostStatus', call: (o) => client.posts.getFacebookPostStatus({ query: { accountId: id, profileId: id, publishId: 'publish' } }, o), method: 'GET', path: '/api/v1/posts/facebook/status', query: `accountId=${id}&profileId=${id}&publishId=publish`, status: 200, response: wireResponse('getFacebookPostStatus') },
    { id: 'getTikTokPostStatus', call: (o) => client.posts.getTikTokPostStatus({ query: { accountId: id, publishId: 'publish' } }, o), method: 'GET', path: '/api/v1/posts/tiktok/status', query: `accountId=${id}&publishId=publish`, status: 200, response: wireResponse('getTikTokPostStatus') },
    { id: 'getTikTokCreatorInfo', call: (o) => client.posts.getTikTokCreatorInfo({ query: { accountId: id } }, o), method: 'GET', path: '/api/v1/posts/tiktok/creator-info', query: `accountId=${id}`, status: 200, response: wireResponse('getTikTokCreatorInfo') },
    { id: 'getYouTubeVideoStatus', call: (o) => client.posts.getYouTubeVideoStatus({ query: { accountId: id, videoId: 'video' } }, o), method: 'GET', path: '/api/v1/posts/youtube/status', query: `accountId=${id}&videoId=video`, status: 200, response: wireResponse('getYouTubeVideoStatus') },
    { id: 'createPublication', call: (o) => client.publications.createPublication({ body: { profileId: id, content: 'hello', media: [{ upload_id: 'staged' }], platforms: [{ platform: 'x', accountId: id }, { platform: 'tiktok', accountId: id, options: { music_usage_confirmed: true, remove_editor_attribution: false } }] } }, { ...o, idempotencyKey: 'publication-key' }), method: 'POST', path: '/api/v1/publications', body: jsonBody({ profileId: id, content: 'hello', media: [{ upload_id: 'staged' }], platforms: [{ platform: 'x', accountId: id }, { platform: 'tiktok', accountId: id, options: { music_usage_confirmed: true, remove_editor_attribution: false } }] }), status: 202, response: wireResponse('createPublication'), idempotencyKey: 'publication-key' },
    { id: 'getPublication', call: (o) => client.publications.getPublication({ path: { publicationId: 'publication/a' } }, o), method: 'GET', path: '/api/v1/publications/publication%2Fa', status: 200, response: wireResponse('getPublication') },
    { id: 'listPublications', call: (o) => client.publications.listPublications({ query: { status: 'scheduled', profileId: id, limit: 10 } }, o), method: 'GET', path: '/api/v1/publications', query: `status=scheduled&profileId=${id}&limit=10`, status: 200, response: wireResponse('listPublications') },
    { id: 'updatePublication', call: (o) => client.publications.updatePublication({ path: { publicationId: id }, body: { scheduledFor: '2026-11-14T08:00:00-05:00', timeZone: 'America/New_York' } }, o), method: 'PATCH', path: `/api/v1/publications/${id}`, body: jsonBody({ scheduledFor: '2026-11-14T08:00:00-05:00', timeZone: 'America/New_York' }), status: 200, response: wireResponse('updatePublication') },
    { id: 'cancelPublication', call: (o) => client.publications.cancelPublication({ path: { publicationId: id } }, o), method: 'DELETE', path: `/api/v1/publications/${id}`, status: 200, response: wireResponse('cancelPublication') },
    { id: 'publishPublication', call: (o) => client.publications.publishPublication({ path: { publicationId: id } }, o), method: 'POST', path: `/api/v1/publications/${id}/publish`, status: 202, response: wireResponse('publishPublication') },
    { id: 'retryPublication', call: (o) => client.publications.retryPublication({ path: { publicationId: id } }, o), method: 'POST', path: `/api/v1/publications/${id}/retry`, status: 202, response: wireResponse('retryPublication') },
    { id: 'listComments', call: (o) => client.comments.listComments({ query: { platform: 'youtube', accountId: id, profileId: id, postId: id, cursor: 'next' } }, o), method: 'GET', path: '/api/v1/comments', query: `platform=youtube&accountId=${id}&profileId=${id}&postId=${id}&cursor=next`, status: 200, response: wireResponse('listComments') },
    { id: 'createComment', call: (o) => client.comments.createComment({ body: { platform: 'youtube', accountId: id, profileId: id, postId: id, message: 'hello' } }, o), method: 'POST', path: '/api/v1/comments', body: jsonBody({ platform: 'youtube', accountId: id, profileId: id, postId: id, message: 'hello' }), status: 201, response: wireResponse('createComment') },
    { id: 'updateComment', call: (o) => client.comments.updateComment({ path: { commentId: 'comment/a' }, body: { platform: 'youtube', accountId: id, profileId: id, liked: false } }, o), method: 'PATCH', path: '/api/v1/comments/comment%2Fa', body: jsonBody({ platform: 'youtube', accountId: id, profileId: id, liked: false }), status: 200, response: wireResponse('updateComment') },
    { id: 'deleteComment', call: (o) => client.comments.deleteComment({ path: { commentId: id }, query: { platform: 'youtube', accountId: id, profileId: id, banAuthor: 'false' } }, o), method: 'DELETE', path: `/api/v1/comments/${id}`, query: `platform=youtube&accountId=${id}&profileId=${id}&banAuthor=false`, status: 204, response: undefined },
    { id: 'listMessages', call: (o) => client.messages.listMessages({ query: { platform: 'facebook', accountId: id, profileId: id, conversationKey: 'facebook:recipient', cursor: 'newer-page', limit: 50 } }, o), method: 'GET', path: '/api/v1/messages', query: `platform=facebook&accountId=${id}&profileId=${id}&conversationKey=facebook%3Arecipient&cursor=newer-page&limit=50`, status: 207, response: wireResponse('listMessages') },
    { id: 'sendMessage', call: (o) => client.messages.sendMessage({ body: { platform: 'whatsapp', accountId: id, profileId: id, recipient: '+15555550123', attachment: { type: 'image', uploadId: 'upload-1' }, caption: 'hello', replyTo: { messageId: 'wamid.0' } } }, { ...o, idempotencyKey: 'send-key' }), method: 'POST', path: '/api/v1/messages', body: jsonBody({ platform: 'whatsapp', accountId: id, profileId: id, recipient: '+15555550123', attachment: { type: 'image', uploadId: 'upload-1' }, caption: 'hello', replyTo: { messageId: 'wamid.0' } }), status: 201, response: wireResponse('sendMessage'), idempotencyKey: 'send-key' },
    { id: 'sendInstagramMessage', call: (o) => client.messages.sendInstagramMessage({ body: { accountId: id, profileId: id, recipient: { commentId: 'comment-1' }, text: 'hello', buttons: [{ type: 'postback', title: 'Yes', payload: 'yes' }, { type: 'url', title: 'Shop', url: 'https://shop.example/' }] } }, { ...o, idempotencyKey: 'instagram-send-key' }), method: 'POST', path: '/api/v1/messages/instagram', body: jsonBody({ accountId: id, profileId: id, recipient: { commentId: 'comment-1' }, text: 'hello', buttons: [{ type: 'postback', title: 'Yes', payload: 'yes' }, { type: 'url', title: 'Shop', url: 'https://shop.example/' }] }), status: 201, response: wireResponse('sendInstagramMessage'), idempotencyKey: 'instagram-send-key' },
    { id: 'getInstagramUser', call: (o) => client.messages.getInstagramUser({ path: { igsid: '1796' }, query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/messages/instagram/users/1796', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getInstagramUser') },
    { id: 'getInstagramConversation', call: (o) => client.messages.getInstagramConversation({ path: { igsid: '1796' }, query: { accountId: id, profileId: id, limit: 3 } }, o), method: 'GET', path: '/api/v1/messages/instagram/conversations/1796', query: `accountId=${id}&profileId=${id}&limit=3`, status: 200, response: wireResponse('getInstagramConversation') },
    { id: 'getMessageMedia', call: (o) => client.messages.getMessageMedia({ path: { messageId: id }, query: { accountId: id, profileId: id } }, o), method: 'GET', path: `/api/v1/messages/${id}/media`, query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getMessageMedia') },
    { id: 'reactToMessage', call: (o) => client.messages.reactToMessage({ path: { messageId: 'mid/1' }, body: { accountId: id, profileId: id, reaction: '❤️' } }, o), method: 'POST', path: '/api/v1/messages/mid%2F1/reactions', body: jsonBody({ accountId: id, profileId: id, reaction: '❤️' }), status: 200, response: wireResponse('reactToMessage') },
    { id: 'removeMessageReaction', call: (o) => client.messages.removeMessageReaction({ path: { messageId: 'mid-1' }, query: { accountId: id, profileId: id } }, o), method: 'DELETE', path: '/api/v1/messages/mid-1/reactions', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('removeMessageReaction') },
    { id: 'sendConversationAction', call: (o) => client.messages.sendConversationAction({ path: { conversationKey: 'facebook:2468' }, body: { accountId: id, profileId: id, action: 'typing_on' } }, o), method: 'POST', path: '/api/v1/conversations/facebook%3A2468/actions', body: jsonBody({ accountId: id, profileId: id, action: 'typing_on' }), status: 200, response: wireResponse('sendConversationAction') },
    { id: 'getMessagingUser', call: (o) => client.messages.getMessagingUser({ path: { userId: '2468' }, query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/messages/users/2468', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getMessagingUser') },
    { id: 'getInstagramAccountInsights', call: (o) => client.analytics.getInstagramAccountInsights({ query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/analytics/instagram/account-insights', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getInstagramAccountInsights') },
    { id: 'getFacebookPageMetrics', call: (o) => client.analytics.getFacebookPageMetrics({ query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/analytics/facebook/page-metrics', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getFacebookPageMetrics') },
    { id: 'getTikTokAccountAnalytics', call: (o) => client.analytics.getTikTokAccountAnalytics({ query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/analytics/tiktok/account-analytics', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getTikTokAccountAnalytics') },
    { id: 'getTikTokAccountInsights', call: (o) => client.analytics.getTikTokAccountInsights({ query: { accountId: id, profileId: id, startDate: '2025-01-01', endDate: '2025-01-02' } }, o), method: 'GET', path: '/api/v1/analytics/tiktok/account-insights', query: `accountId=${id}&profileId=${id}&startDate=2025-01-01&endDate=2025-01-02`, status: 200, response: wireResponse('getTikTokAccountInsights') },
    { id: 'getTikTokVideoInsights', call: (o) => client.analytics.getTikTokVideoInsights({ query: { accountId: id, profileId: id, videoIds: 'v1' } }, o), method: 'GET', path: '/api/v1/analytics/tiktok/video-insights', query: `accountId=${id}&profileId=${id}&videoIds=v1`, status: 200, response: wireResponse('getTikTokVideoInsights') },
    { id: 'getInstagramPostInsights', call: (o) => client.analytics.getInstagramPostInsights({ query: { accountId: id, profileId: id, postIds: '1790,1791' } }, o), method: 'GET', path: '/api/v1/analytics/instagram/post-insights', query: `accountId=${id}&profileId=${id}&postIds=1790%2C1791`, status: 200, response: wireResponse('getInstagramPostInsights') },
    { id: 'getYouTubeChannelInsights', call: (o) => client.analytics.getYouTubeChannelInsights({ query: { accountId: id, profileId: id, startDate: '2025-01-01', endDate: '2025-01-02' } }, o), method: 'GET', path: '/api/v1/analytics/youtube/channel-insights', query: `accountId=${id}&profileId=${id}&startDate=2025-01-01&endDate=2025-01-02`, status: 200, response: wireResponse('getYouTubeChannelInsights') },
    { id: 'getYouTubeVideoInsights', call: (o) => client.analytics.getYouTubeVideoInsights({ query: { accountId: id, profileId: id, videoIds: 'v1' } }, o), method: 'GET', path: '/api/v1/analytics/youtube/video-insights', query: `accountId=${id}&profileId=${id}&videoIds=v1`, status: 200, response: wireResponse('getYouTubeVideoInsights') },
    { id: 'getLinkedInAccountInsights', call: (o) => client.analytics.getLinkedInAccountInsights({ query: { accountId: id, profileId: id, days: 7 } }, o), method: 'GET', path: '/api/v1/analytics/linkedin/account-insights', query: `accountId=${id}&profileId=${id}&days=7`, status: 200, response: wireResponse('getLinkedInAccountInsights') },
    { id: 'getLinkedInPostInsights', call: (o) => client.analytics.getLinkedInPostInsights({ query: { accountId: id, profileId: id, postUrns: 'urn:li:share:1' } }, o), method: 'GET', path: '/api/v1/analytics/linkedin/post-insights', query: `accountId=${id}&profileId=${id}&postUrns=urn%3Ali%3Ashare%3A1`, status: 200, response: wireResponse('getLinkedInPostInsights') },
    { id: 'getThreadsAccountInsights', call: (o) => client.analytics.getThreadsAccountInsights({ query: { accountId: id, profileId: id, startDate: '2025-01-01', endDate: '2025-01-30' } }, o), method: 'GET', path: '/api/v1/analytics/threads/account-insights', query: `accountId=${id}&profileId=${id}&startDate=2025-01-01&endDate=2025-01-30`, status: 200, response: wireResponse('getThreadsAccountInsights') },
    { id: 'getThreadsPostInsights', call: (o) => client.analytics.getThreadsPostInsights({ query: { accountId: id, profileId: id, postIds: '17890001,17890002' } }, o), method: 'GET', path: '/api/v1/analytics/threads/post-insights', query: `accountId=${id}&profileId=${id}&postIds=17890001%2C17890002`, status: 200, response: wireResponse('getThreadsPostInsights') },
    { id: 'listAdBusinesses', call: (o) => client.ads.listAdBusinesses({ query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/ads/businesses', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('listAdBusinesses') },
    { id: 'listAdAccounts', call: (o) => client.ads.listAdAccounts({ query: { accountId: id, profileId: id, refresh: 'true' } }, o), method: 'GET', path: '/api/v1/ads/accounts', query: `accountId=${id}&profileId=${id}&refresh=true`, status: 200, response: wireResponse('listAdAccounts') },
    { id: 'createAdAccount', call: (o) => client.ads.createAdAccount({ query: { accountId: id, profileId: id }, body: { businessId: 'business', name: 'Ads', timezone: 'UTC' } }, { ...o, idempotencyKey: 'ad-key' }), method: 'POST', path: '/api/v1/ads/accounts', query: `accountId=${id}&profileId=${id}`, body: jsonBody({ businessId: 'business', name: 'Ads', timezone: 'UTC' }), status: 201, response: wireResponse('createAdAccount'), idempotencyKey: 'ad-key' },
    { id: 'getAdAccount', call: (o) => client.ads.getAdAccount({ path: { adAccountId: 'act/a' }, query: { accountId: id, profileId: id } }, o), method: 'GET', path: '/api/v1/ads/accounts/act%2Fa', query: `accountId=${id}&profileId=${id}`, status: 200, response: wireResponse('getAdAccount') },
    { id: 'updateAdAccount', call: (o) => client.ads.updateAdAccount({ path: { adAccountId: 'act/a' }, query: { accountId: id, profileId: id }, body: { name: 'Ads', spendCap: 0 } }, o), method: 'PATCH', path: '/api/v1/ads/accounts/act%2Fa', query: `accountId=${id}&profileId=${id}`, body: jsonBody({ name: 'Ads', spendCap: 0 }), status: 200, response: wireResponse('updateAdAccount') },
    { id: 'getAdTree', call: (o) => client.ads.getAdTree({ query: { accountId: id, profileId: id, adAccountId: 'act_1', since: '2025-01-01', until: '2025-01-02' } }, o), method: 'GET', path: '/api/v1/ads/tree', query: `accountId=${id}&profileId=${id}&adAccountId=act_1&since=2025-01-01&until=2025-01-02`, status: 200, response: wireResponse('getAdTree') },
    { id: 'getAdInsights', call: (o) => client.ads.getAdInsights({ query: { accountId: id, profileId: id, adAccountId: 'act_1', objectId: '1', since: '2025-01-01', until: '2025-01-02' } }, o), method: 'GET', path: '/api/v1/ads/insights', query: `accountId=${id}&profileId=${id}&adAccountId=act_1&objectId=1&since=2025-01-01&until=2025-01-02`, status: 200, response: wireResponse('getAdInsights') },
    { id: 'listAdLeads', call: (o) => client.ads.listAdLeads({ query: { accountId: id, profileId: id, formId: 'form-1' } }, o), method: 'GET', path: '/api/v1/ads/leads', query: `accountId=${id}&profileId=${id}&formId=form-1`, status: 200, response: wireResponse('listAdLeads') },
    { id: 'createCampaign', call: (o) => client.ads.createCampaign({ query: { accountId: id, profileId: id }, body: { adAccountId: 'act_1', pagePostId: '1', dailyBudget: 0, startDate: '2025-01-01', endDate: '2025-01-02', campaignName: 'Campaign' } }, { ...o, idempotencyKey: 'campaign-key' }), method: 'POST', path: '/api/v1/ads/campaigns', query: `accountId=${id}&profileId=${id}`, body: jsonBody({ adAccountId: 'act_1', pagePostId: '1', dailyBudget: 0, startDate: '2025-01-01', endDate: '2025-01-02', campaignName: 'Campaign' }), status: 200, response: wireResponse('createCampaign'), idempotencyKey: 'campaign-key' },
    { id: 'deleteCampaign', call: (o) => client.ads.deleteCampaign({ path: { campaignId: 'campaign/a' }, query: { accountId: id, profileId: id, adAccountId: 'act_1' } }, o), method: 'DELETE', path: '/api/v1/ads/campaigns/campaign%2Fa', query: `accountId=${id}&profileId=${id}&adAccountId=act_1`, status: 204, response: wireResponse('deleteCampaign') },
    { id: 'setAdStatus', call: (o) => client.ads.setAdStatus({ query: { accountId: id, profileId: id }, body: { adAccountId: 'act_1', objectId: '1', status: 'PAUSED' } }, o), method: 'PUT', path: '/api/v1/ads/status', query: `accountId=${id}&profileId=${id}`, body: jsonBody({ adAccountId: 'act_1', objectId: '1', status: 'PAUSED' }), status: 200, response: wireResponse('setAdStatus') },
    { id: 'updateAdGroup', call: (o) => client.ads.updateAdGroup({ path: { adGroupId: '2' }, query: { accountId: id }, body: { adAccountId: '7000000001', dailyBudget: 25 } }, o), method: 'PATCH', path: '/api/v1/ads/ad-groups/2', query: `accountId=${id}`, body: jsonBody({ adAccountId: '7000000001', dailyBudget: 25 }), status: 200, response: wireResponse('updateAdGroup') },
    { id: 'listAdTargeting', call: (o) => client.ads.listAdTargeting({ query: { accountId: id, adAccountId: '7000000001', type: 'regions' } }, o), method: 'GET', path: '/api/v1/ads/targeting', query: `accountId=${id}&adAccountId=7000000001&type=regions`, status: 200, response: wireResponse('listAdTargeting') },
    { id: 'listAdIdentities', call: (o) => client.ads.listAdIdentities({ query: { accountId: id, adAccountId: '7000000001' } }, o), method: 'GET', path: '/api/v1/ads/identities', query: `accountId=${id}&adAccountId=7000000001`, status: 200, response: wireResponse('listAdIdentities') },
    { id: 'createAdIdentity', call: (o) => client.ads.createAdIdentity({ query: { accountId: id }, body: { adAccountId: '7000000001', displayName: 'Brand', avatar: { url: 'https://cdn.example/a.png' } } }, o), method: 'POST', path: '/api/v1/ads/identities', query: `accountId=${id}`, body: jsonBody({ adAccountId: '7000000001', displayName: 'Brand', avatar: { url: 'https://cdn.example/a.png' } }), status: 201, response: wireResponse('createAdIdentity') },
    { id: 'updateCampaign', call: (o) => client.ads.updateCampaign({ path: { campaignId: '3' }, query: { accountId: id }, body: { adAccountId: 'act_1', spendCap: null } }, o), method: 'PATCH', path: '/api/v1/ads/campaigns/3', query: `accountId=${id}`, body: jsonBody({ adAccountId: 'act_1', spendCap: null }), status: 200, response: wireResponse('updateCampaign') },
    { id: 'deleteAdGroup', call: (o) => client.ads.deleteAdGroup({ path: { adGroupId: '2' }, query: { accountId: id, adAccountId: 'act_1' } }, o), method: 'DELETE', path: '/api/v1/ads/ad-groups/2', query: `accountId=${id}&adAccountId=act_1`, status: 204, response: wireResponse('deleteAdGroup') },
    { id: 'deleteAd', call: (o) => client.ads.deleteAd({ path: { adId: '4' }, query: { accountId: id, adAccountId: 'act_1' } }, o), method: 'DELETE', path: '/api/v1/ads/ads/4', query: `accountId=${id}&adAccountId=act_1`, status: 204, response: wireResponse('deleteAd') },
    { id: 'estimateAdReach', call: (o) => client.ads.estimateAdReach({ query: { accountId: id }, body: { adAccountId: 'act_1', targeting: { locations: { countries: ['US'] } } } }, o), method: 'POST', path: '/api/v1/ads/reach-estimate', query: `accountId=${id}`, body: jsonBody({ adAccountId: 'act_1', targeting: { locations: { countries: ['US'] } } }), status: 200, response: wireResponse('estimateAdReach') },
    { id: 'listAdInstagramAccounts', call: (o) => client.ads.listAdInstagramAccounts({ query: { accountId: id, adAccountId: 'act_1' } }, o), method: 'GET', path: '/api/v1/ads/instagram-accounts', query: `accountId=${id}&adAccountId=act_1`, status: 200, response: wireResponse('listAdInstagramAccounts') },
    { id: 'listAdPixels', call: (o) => client.ads.listAdPixels({ query: { accountId: id, adAccountId: 'act_1' } }, o), method: 'GET', path: '/api/v1/ads/pixels', query: `accountId=${id}&adAccountId=act_1`, status: 200, response: wireResponse('listAdPixels') },
    { id: 'createAdLeadForm', call: (o) => client.ads.createAdLeadForm({ query: { accountId: id }, body: leadFormBody }, o), method: 'POST', path: '/api/v1/ads/leads/forms', query: `accountId=${id}`, body: jsonBody(leadFormBody), status: 201, response: wireResponse('createAdLeadForm') },
    { id: 'createAdPixel', call: (o) => client.ads.createAdPixel({ query: { accountId: id }, body: { adAccountId: 'act_1', name: 'New pixel' } }, o), method: 'POST', path: '/api/v1/ads/pixels', query: `accountId=${id}`, body: jsonBody({ adAccountId: 'act_1', name: 'New pixel' }), status: 201, response: wireResponse('createAdPixel') },
    { id: 'sendAdEvents', call: (o) => client.ads.sendAdEvents({ query: { accountId: id }, body: { adAccountId: 'act_1', pixelId: '1234', events: [{ eventName: 'Purchase', eventTime: 1797000000, eventId: 'order-1', actionSource: 'website', eventSourceUrl: 'https://shop.example/thanks', userData: { em: 'a'.repeat(64) }, customData: { value: 12.5, currency: 'USD' } }] } }, o), method: 'POST', path: '/api/v1/ads/events', query: `accountId=${id}`, body: jsonBody({ adAccountId: 'act_1', pixelId: '1234', events: [{ eventName: 'Purchase', eventTime: 1797000000, eventId: 'order-1', actionSource: 'website', eventSourceUrl: 'https://shop.example/thanks', userData: { em: 'a'.repeat(64) }, customData: { value: 12.5, currency: 'USD' } }] }), status: 200, response: wireResponse('sendAdEvents') },
    { id: 'listAdPages', call: (o) => client.ads.listAdPages({ query: { accountId: id } }, o), method: 'GET', path: '/api/v1/ads/pages', query: `accountId=${id}`, status: 200, response: wireResponse('listAdPages') },
    { id: 'updateAd', call: (o) => client.ads.updateAd({ path: { adId: '4' }, query: { accountId: id }, body: { adAccountId: 'act_1', copy: { headline: 'New headline' }, confirmReview: true } }, o), method: 'PATCH', path: '/api/v1/ads/ads/4', query: `accountId=${id}`, body: jsonBody({ adAccountId: 'act_1', copy: { headline: 'New headline' }, confirmReview: true }), status: 200, response: wireResponse('updateAd') },
    { id: 'copyAd', call: (o) => client.ads.copyAd({ path: { adId: '4' }, query: { accountId: id }, body: { adAccountId: 'act_1', adSetId: 'set-2' } }, { ...o, idempotencyKey: 'copy-key' }), method: 'POST', path: '/api/v1/ads/ads/4/copies', query: `accountId=${id}`, body: jsonBody({ adAccountId: 'act_1', adSetId: 'set-2' }), status: 201, response: wireResponse('copyAd'), idempotencyKey: 'copy-key' },
    { id: 'getUsage', call: (o) => client.usage.getUsage({}, o), method: 'GET', path: '/api/v1/usage', status: 200, response: wireResponse('getUsage') },
    { id: 'getXUsage', call: (o) => client.usage.getXUsage({}, o), method: 'GET', path: '/api/v1/usage/x', status: 200, response: wireResponse('getXUsage') },
    { id: 'listWebhooks', call: (o) => client.webhooks.listWebhooks({ query: { profileId: id } }, o), method: 'GET', path: '/api/v1/webhooks', query: `profileId=${id}`, status: 200, response: wireResponse('listWebhooks') },
    { id: 'createWebhook', call: (o) => client.webhooks.createWebhook({ body: { profileId: id, url: 'https://hooks.example/adeli', events: ['message.created'], platform: 'whatsapp' } }, o), method: 'POST', path: '/api/v1/webhooks', body: jsonBody({ profileId: id, url: 'https://hooks.example/adeli', events: ['message.created'], platform: 'whatsapp' }), status: 201, response: wireResponse('createWebhook') },
    { id: 'deleteWebhook', call: (o) => client.webhooks.deleteWebhook({ path: { webhookId: 'webhook/a' } }, o), method: 'DELETE', path: '/api/v1/webhooks/webhook%2Fa', status: 204, response: undefined },
    { id: 'testWebhook', call: (o) => client.webhooks.testWebhook({ path: { webhookId: 'webhook/a' }, body: { type: 'message.created', platform: 'facebook' } }, o), method: 'POST', path: '/api/v1/webhooks/webhook%2Fa/test', body: jsonBody({ type: 'message.created', platform: 'facebook' }), status: 200, response: wireResponse('testWebhook') },
  ];

  const { operations } = await import('../src/operations.js');
  expect(new Set(cases.map((item) => item.id))).toEqual(new Set(Object.keys(operations)));
  expect(cases).toHaveLength(Object.keys(operations).length);
  expect(declaredSuccessPairs()).toHaveLength(112);
  for (const fixture of cases) {
    for (const status of successStatuses(fixture.id)) {
      delete state.request;
      const successFixture = { ...fixture, status: Number(status), response: status === '204' ? undefined : wireResponse(fixture.id, status) };
      currentFixture = successFixture;
      const controller = new AbortController();
      let result: ApiResponse<unknown>;
      try { result = await fixture.call({ signal: controller.signal, timeoutMs: 12_345 }); }
      catch (error) { throw new Error(`${fixture.id} ${status}: ${error instanceof Error ? error.message : String(error)}`); }
      const request = requireRequest(state.request, fixture.id);
      expect(request.method, fixture.id).toBe(fixture.method);
      expect(`${new URL(request.url).pathname}`, fixture.id).toBe(fixture.path);
      expect(new URL(request.url).search, fixture.id).toBe(fixture.query ? `?${fixture.query}` : '');
      expect(request.headers.get('authorization'), fixture.id).toBe(fixture.anonymous ? null : `Bearer ${fixture.bearer ?? key}`);
      expect(request.headers.get('accept'), fixture.id).toBe('application/json');
      expect(request.signal.aborted, fixture.id).toBe(false);
      if (fixture.idempotencyKey) expect(request.headers.get('idempotency-key')).toBe(fixture.idempotencyKey);
      if (fixture.body === undefined) expect(request.body, fixture.id).toBeNull();
      else if (typeof fixture.body === 'function') await fixture.body(request);
      else expect(JSON.parse(await request.clone().text()), fixture.id).toEqual(fixture.body);
      expect(result.status, fixture.id).toBe(successFixture.status);
      expect(result.data, fixture.id).toEqual(successFixture.response);
      expect(result.headers.get('x-fixture'), fixture.id).toBe(fixture.id);
      validateSuccess(fixture.id, status, result.data);
    }
  }

  returnUnauthorized = true;
  for (const fixture of cases) {
    delete state.request;
    currentFixture = fixture;
    const error = await fixture.call({ signal: new AbortController().signal, timeoutMs: 12_345 }).then(
      () => { throw new Error(`${fixture.id}: method swallowed the documented 401 response`); },
      reason => reason,
    );
    expect(requireRequest(state.request, fixture.id).method, fixture.id).toBe(fixture.method);
    expect(error, fixture.id).toMatchObject({ status: 401, code: 'unauthorized', details: unauthorizedDetails });
    expect((error as { headers: Headers }).headers.get('x-error-fixture'), fixture.id).toBe(fixture.id);
  }
});

test('idempotent Ads writes preserve fresh 201 and replay 200 responses', async () => {
  const seenKeys: string[] = [];
  let attempt = 0;
  const bodies = [{ adAccount: { id: 'act_1' }, replayed: false }, { adAccount: { id: 'act_1' }, replayed: true }];
  const client = new Adeli({ apiKey: key, baseURL, fetch: async (_input, init) => {
    seenKeys.push(new Headers(init?.headers).get('idempotency-key') ?? '');
    const status = attempt++ === 0 ? 201 : 200;
    return new Response(JSON.stringify(bodies[status === 201 ? 0 : 1]), { status, headers: { 'content-type': 'application/json' } });
  } });
  const args = { body: { businessId: 'business', name: 'Ads', timezone: 'UTC' as const } };
  await expect(client.ads.createAdAccount(args, { idempotencyKey: 'stable-ad-key' })).resolves.toMatchObject({ status: 201, data: bodies[0] });
  await expect(client.ads.createAdAccount(args, { idempotencyKey: 'stable-ad-key' })).resolves.toMatchObject({ status: 200, data: bodies[1] });
  expect(seenKeys).toEqual(['stable-ad-key', 'stable-ad-key']);
});

test('message sends accept a 200 idempotent replay and surface idempotency conflicts, never retrying', async () => {
  const seenKeys: string[] = [];
  const replies = [
    { status: 201, body: { ...message, id: 'message-9', platform: 'instagram', providerId: 'mid-9' } },
    { status: 200, body: { ...message, id: 'message-9', platform: 'instagram', providerId: 'mid-9' } },
    { status: 409, body: { error: { code: 'idempotency_conflict', message: 'This Idempotency-Key was used with a different request', details: null } } },
    { status: 409, body: { error: { code: 'idempotency_in_progress', message: 'A request with this Idempotency-Key is still running', details: null } } },
  ];
  let call = 0;
  const client = new Adeli({ apiKey: key, baseURL, maxRetries: 3, fetch: async (_input, init) => {
    seenKeys.push(new Headers(init?.headers).get('idempotency-key') ?? '');
    const reply = replies[call++]!;
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } });
  } });
  const body = { platform: 'instagram' as const, accountId: id, recipient: 'igsid-1', text: 'hello' };
  const first = await client.messages.sendMessage({ body }, { idempotencyKey: 'send-once' });
  validateSuccess('sendMessage', '201', first.data);
  const replay = await client.messages.sendMessage({ body }, { idempotencyKey: 'send-once' });
  validateSuccess('sendMessage', '200', replay.data);
  expect(replay).toMatchObject({ status: 200, data: { id: 'message-9' } });
  await expect(client.messages.sendMessage({ body: { ...body, text: 'changed' } }, { idempotencyKey: 'send-once' })).rejects.toMatchObject({ status: 409, code: 'idempotency_conflict' });
  await expect(client.messages.sendInstagramMessage({ body: { accountId: id, recipient: { id: 'igsid-1' }, text: 'hello' } }, { idempotencyKey: 'send-twice' })).rejects.toMatchObject({ status: 409, code: 'idempotency_in_progress' });
  expect(seenKeys).toEqual(['send-once', 'send-once', 'send-once', 'send-twice']);
  await expect(client.messages.sendMessage({ body }, { idempotencyKey: ' ' })).rejects.toThrow(TypeError);
});

test('comment responses carry the nullable authorId through listComments and Instagram createComment', async () => {
  const anonymous = { ...comment, id: 'comment-2', authorId: null };
  const bodies = [
    { platform: 'instagram', accountId: id, profileId: id, postId: null, posts: [], comments: [comment, anonymous], nextCursor: null, complete: true, syncedAt: null },
    { platform: 'instagram', accountId: id, profileId: id, comment },
  ];
  let call = 0;
  const client = new Adeli({ apiKey: key, baseURL, fetch: async () => {
    const index = call++;
    return new Response(JSON.stringify(bodies[index]), { status: index === 0 ? 200 : 201, headers: { 'content-type': 'application/json' } });
  } });
  const listed = await client.comments.listComments({ query: { platform: 'instagram', accountId: id } });
  validateSuccess('listComments', '200', listed.data);
  expect(listed.data.comments.map((item) => item.authorId)).toEqual(['author-1', null]);
  const created = await client.comments.createComment({ body: { platform: 'instagram', accountId: id, postId: 'media-1', message: 'hello' } });
  validateSuccess('createComment', '201', created.data);
  expect(created.data).toMatchObject({ comment: { id: 'comment-1', authorId: 'author-1' } });
});

test('Instagram user reads surface the consent error', async () => {
  const client = new Adeli({ apiKey: key, baseURL, fetch: async () => new Response(JSON.stringify({ error: { code: 'user_consent_required', message: 'Instagram shares this person\'s profile only after they have sent the account a message or tapped one of its buttons', details: null } }), { status: 409, headers: { 'content-type': 'application/json' } }) });
  await expect(client.messages.getInstagramUser({ path: { igsid: '1796' }, query: { accountId: id } })).rejects.toMatchObject({ status: 409, code: 'user_consent_required' });
});

test('Instagram conversation reads type their messages and accept an empty conversation', async () => {
  const client = new Adeli({ apiKey: key, baseURL, fetch: async () => new Response(JSON.stringify({ platform: 'instagram', accountId: id, profileId: id, conversationId: null, messages: [] }), { status: 200, headers: { 'content-type': 'application/json' } }) });
  const read = await client.messages.getInstagramConversation({ path: { igsid: '1796' }, query: { accountId: id } });
  validateSuccess('getInstagramConversation', '200', read.data);
  expect(read.data).toEqual({ platform: 'instagram', accountId: id, profileId: id, conversationId: null, messages: [] });
});

test('Instagram private-reply conflicts surface their documented error codes', async () => {
  const client = new Adeli({ apiKey: key, baseURL, fetch: async () => new Response(JSON.stringify({ error: { code: 'private_reply_already_sent', message: 'A private reply was already sent for this comment', details: null } }), { status: 409, headers: { 'content-type': 'application/json' } }) });
  await expect(client.messages.sendInstagramMessage({ body: { accountId: id, recipient: { commentId: 'comment-1' }, text: 'hello' } })).rejects.toMatchObject({ status: 409, code: 'private_reply_already_sent' });
});

test('createAgentSignup sends no API key and returns a signup token, not an API key', async () => {
  const seen: { url: string; authorization: string | null }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    seen.push({ url: new URL(request.url).pathname, authorization: request.headers.get('authorization') });
    return new Response(JSON.stringify(wireResponse('createAgentSignup')), { status: 201, headers: { 'content-type': 'application/json' } });
  };
  const previous = process.env.ADELI_API_KEY;
  process.env.ADELI_API_KEY = 'ambient-key';
  try {
    const result = await Adeli.createAgentSignup({ body: {} }, { baseURL, fetch: fetchImpl, maxRetries: 3 });
    validateSuccess('createAgentSignup', '201', result.data);
    expect(result.data).toMatchObject({ signupId: id, signupToken, pollIntervalSeconds: 5 });
    expect(result.data).not.toHaveProperty('apiKey');
    expect(result).not.toHaveProperty('client');
    await Adeli.getAgentSignup({ signupId: result.data.signupId, signupToken: result.data.signupToken }, { baseURL, fetch: fetchImpl });
  } finally {
    if (previous === undefined) delete process.env.ADELI_API_KEY; else process.env.ADELI_API_KEY = previous;
  }
  expect(seen).toEqual([
    { url: '/api/v1/agent-signups', authorization: null },
    { url: `/api/v1/agent-signups/${id}`, authorization: `Bearer ${signupToken}` },
  ]);
});

test('signup-token calls need a token and never send an API key', async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => { calls += 1; return new Response('{}', { status: 200 }); };
  const previous = process.env.ADELI_API_KEY;
  process.env.ADELI_API_KEY = 'ambient-key';
  try {
    await expect(Adeli.getAgentSignup({ signupId: id, signupToken: '' }, { baseURL, fetch: fetchImpl })).rejects.toBeInstanceOf(ConfigurationError);
    await expect(Adeli.collectAgentSignupApiKey({ signupId: id, signupToken: undefined as unknown as string }, { baseURL, fetch: fetchImpl })).rejects.toBeInstanceOf(ConfigurationError);
    await expect(Adeli.updateAgentSignup({ signupId: id, signupToken: 'ast_bad\ntoken', body: { contactEmail: 'owner@example.com' } }, { baseURL, fetch: fetchImpl })).rejects.toThrow(/control characters/);
  } finally {
    if (previous === undefined) delete process.env.ADELI_API_KEY; else process.env.ADELI_API_KEY = previous;
  }
  expect(calls).toBe(0);
});

test('signup-token errors redact the token exactly like an API key', async () => {
  const fetchImpl: typeof fetch = async () => new Response(JSON.stringify({ error: { code: `bad_${signupToken}`, message: `Unknown token ${signupToken}`, details: { echoed: signupToken, [signupToken]: [signupToken] } } }), { status: 401, headers: { 'content-type': 'application/json' } });
  const error = await Adeli.getAgentSignup({ signupId: id, signupToken }, { baseURL, fetch: fetchImpl }).then(() => { throw new Error('expected a 401'); }, (reason: unknown) => reason);
  expect(error).toBeInstanceOf(AuthenticationError);
  expect(JSON.stringify({ message: (error as Error).message, code: (error as AuthenticationError).code, details: (error as AuthenticationError).details })).not.toContain(signupToken);
  expect(error).toMatchObject({ status: 401, code: 'bad_[REDACTED]', message: 'Unknown token [REDACTED]', details: { echoed: '[REDACTED]', '[REDACTED]': ['[REDACTED]'] } });
});

test('collectAgentSignupApiKey returns the 202 pending body as-is and is never retried', async () => {
  let calls = 0;
  const pending = wireResponse('collectAgentSignupApiKey', '202');
  const fetchImpl: typeof fetch = async () => { calls += 1; return new Response(JSON.stringify(pending), { status: 202, headers: { 'content-type': 'application/json', 'retry-after': '5' } }); };
  const result = await Adeli.collectAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: fetchImpl, maxRetries: 3 });
  validateSuccess('collectAgentSignupApiKey', '202', result.data);
  expect(result).toMatchObject({ status: 202, data: { status: 'pending', pollIntervalSeconds: 5 } });
  const slowDown: typeof fetch = async () => { calls += 1; return new Response(JSON.stringify({ error: { code: 'slow_down', message: 'slow down', details: { retryAfterSeconds: 5 } } }), { status: 429, headers: { 'content-type': 'application/json', 'retry-after': '5' } }); };
  await expect(Adeli.collectAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: slowDown, maxRetries: 3 })).rejects.toBeInstanceOf(RateLimitError);
  expect(calls).toBe(2);
});

describe('waitForAgentSignupApiKey', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  type Reply = { status: number; body: unknown; headers?: Record<string, string> };
  function scripted(replies: Reply[]): { fetch: typeof fetch; seen: { at: number; authorization: string | null; path: string }[] } {
    const seen: { at: number; authorization: string | null; path: string }[] = [];
    let index = 0;
    return {
      seen,
      fetch: async (input, init) => {
        const request = new Request(input, init);
        seen.push({ at: Date.now(), authorization: request.headers.get('authorization'), path: new URL(request.url).pathname });
        const reply = replies[Math.min(index++, replies.length - 1)]!;
        return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json', ...reply.headers } });
      },
    };
  }
  const pending = (): Reply => ({ status: 202, body: wireResponse('collectAgentSignupApiKey', '202'), headers: { 'retry-after': '5' } });
  const claimed = (): Reply => ({ status: 200, body: wireResponse('collectAgentSignupApiKey', '200') });
  const failure = (status: number, code: string, headers: Record<string, string> = {}, details: unknown = null): Reply => ({ status, body: { error: { code, message: code, details } }, headers });

  test('polls at pollIntervalSeconds while pending, then resolves with the key and a client that uses it', async () => {
    const script = scripted([pending(), pending(), claimed(), { status: 200, body: { message: 'ok', you: { name: null, organization: 'Org', profile }, apiKey: { label: null, prefix: 'ade_', createdAt: profile.createdAt }, accountsConnected: [], docs: 'https://docs.example' } }]);
    const start = Date.now();
    const waiting = Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch });
    await vi.advanceTimersByTimeAsync(10_000);
    const result = await waiting;
    expect(result).toMatchObject({ status: 200, data: { status: 'claimed', apiKey: 'ade_new_key', profileId: id } });
    expect(script.seen.map((entry) => entry.at - start)).toEqual([0, 5_000, 10_000]);
    expect(script.seen.every((entry) => entry.authorization === `Bearer ${signupToken}` && entry.path === `/api/v1/agent-signups/${id}/api-key`)).toBe(true);
    await result.client.getMe();
    expect(script.seen.at(-1)).toMatchObject({ authorization: 'Bearer ade_new_key', path: '/api/v1/me' });
  });

  test('waits for Retry-After on 429 slow_down, then keeps polling', async () => {
    const script = scripted([failure(429, 'slow_down', { 'retry-after': '7' }, { retryAfterSeconds: 7 }), claimed()]);
    const start = Date.now();
    const waiting = Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch });
    await vi.advanceTimersByTimeAsync(7_000);
    await expect(waiting).resolves.toMatchObject({ data: { apiKey: 'ade_new_key' } });
    expect(script.seen.map((entry) => entry.at - start)).toEqual([0, 7_000]);
  });

  test('honours a longer Retry-After on 202 than the poll interval', async () => {
    const script = scripted([{ ...pending(), headers: { 'retry-after': '12' } }, claimed()]);
    const start = Date.now();
    const waiting = Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch });
    await vi.advanceTimersByTimeAsync(12_000);
    await waiting;
    expect(script.seen.map((entry) => entry.at - start)).toEqual([0, 12_000]);
  });

  test('rejects on 410 claim_expired and 409 api_key_already_issued', async () => {
    const expired = scripted([pending(), failure(410, 'claim_expired')]);
    const waiting = Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: expired.fetch });
    const assertion = expect(waiting).rejects.toMatchObject({ status: 410, code: 'claim_expired' });
    await vi.advanceTimersByTimeAsync(5_000);
    await assertion;
    expect(expired.seen).toHaveLength(2);
    const issued = scripted([failure(409, 'api_key_already_issued')]);
    await expect(Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: issued.fetch })).rejects.toMatchObject({ status: 409, code: 'api_key_already_issued' });
  });

  test('rejects with TimeoutError once maxWaitMs would pass', async () => {
    const script = scripted([pending()]);
    const waiting = Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch, maxWaitMs: 12_000 });
    const assertion = expect(waiting).rejects.toBeInstanceOf(TimeoutError);
    await vi.advanceTimersByTimeAsync(12_000);
    await assertion;
    expect(script.seen).toHaveLength(3);
  });

  test('stops with CancellationError when the signal aborts between polls', async () => {
    const script = scripted([pending()]);
    const controller = new AbortController();
    const waiting = Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch, signal: controller.signal });
    const assertion = expect(waiting).rejects.toBeInstanceOf(CancellationError);
    await vi.advanceTimersByTimeAsync(2_000);
    controller.abort();
    await assertion;
    expect(script.seen).toHaveLength(1);
  });

  test('validates its own options before polling', async () => {
    const script = scripted([claimed()]);
    await expect(Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch, maxWaitMs: 0 })).rejects.toBeInstanceOf(RangeError);
    await expect(Adeli.waitForAgentSignupApiKey({ signupId: id, signupToken }, { baseURL, fetch: script.fetch, pollIntervalSeconds: -1 })).rejects.toBeInstanceOf(RangeError);
    expect(script.seen).toHaveLength(0);
  });
});

test('createAgentSignup sends an Idempotency-Key when given one, and still never retries', async () => {
  const seen: (string | null)[] = [];
  const fetchImpl: typeof fetch = async (_input, init) => {
    seen.push(new Headers(init?.headers).get('idempotency-key'));
    return new Response(JSON.stringify({ error: { code: 'internal_error', message: 'boom' } }), { status: 502, headers: { 'content-type': 'application/json' } });
  };
  await expect(Adeli.createAgentSignup({ body: {} }, { baseURL, fetch: fetchImpl, maxRetries: 3, idempotencyKey: 'signup-key-1' })).rejects.toMatchObject({ status: 502 });
  expect(seen).toEqual(['signup-key-1']);
});

test('createAgentSignup is never retried, even on a 429', async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ error: { code: 'agent_signup_limit', message: 'limit', details: { retryAfterSeconds: 60 } } }), { status: 429, headers: { 'content-type': 'application/json', 'retry-after': '1' } });
  };
  await expect(Adeli.createAgentSignup({ body: { termsAccepted: true } }, { baseURL, fetch: fetchImpl, maxRetries: 3 })).rejects.toMatchObject({ status: 429, code: 'agent_signup_limit' });
  expect(calls).toBe(1);
});
