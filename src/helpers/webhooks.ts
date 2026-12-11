import { createHmac, timingSafeEqual } from 'node:crypto';
import { ConfigurationError, MalformedResponseError } from '@adeli/sdk';
import type { CreateWebhookBody } from '../resources/webhooks.js';

/** The raw request body exactly as received. Verify before parsing; re-serialized JSON will not match. */
export type WebhookPayload = string | Uint8Array;

export interface VerifyWebhookSignatureInput {
  /** The raw request body. */
  readonly payload: WebhookPayload;
  /** The `Adeli-Signature` header: `t=<unix seconds>,v1=<hex HMAC-SHA256>`. */
  readonly header: string | null | undefined;
  /** The webhook's signing secret, returned once by `createWebhook`. */
  readonly secret: string;
  /** Maximum age (or clock skew) of the signed timestamp. Defaults to 300 seconds. */
  readonly toleranceSeconds?: number;
  /** Current time in unix seconds, for tests. Defaults to the system clock. */
  readonly now?: number;
}

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Check an `Adeli-Signature` header against the raw body. Returns false for a
 * malformed header, a timestamp outside the tolerance, or a signature mismatch;
 * the comparison is constant-time. Throws only for a missing secret or an
 * invalid tolerance, which are configuration mistakes rather than bad deliveries.
 */
export function verifyWebhookSignature(input: VerifyWebhookSignatureInput): boolean {
  if (typeof input.secret !== 'string' || input.secret.length === 0) throw new ConfigurationError('verifyWebhookSignature requires the webhook signing secret');
  const tolerance = input.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  if (!Number.isFinite(tolerance) || tolerance < 0) throw new ConfigurationError('toleranceSeconds must be a finite, non-negative number');
  const parsed = parseSignatureHeader(input.header);
  if (!parsed) return false;
  const now = input.now ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - parsed.timestamp) > tolerance) return false;
  const expected = createHmac('sha256', input.secret).update(`${parsed.timestamp}.`).update(input.payload).digest();
  return timingSafeEqual(expected, Buffer.from(parsed.signature, 'hex'));
}

function parseSignatureHeader(header: string | null | undefined): { timestamp: number; signature: string } | undefined {
  if (typeof header !== 'string') return undefined;
  const fields = new Map<string, string>();
  for (const part of header.split(',')) {
    const separator = part.indexOf('=');
    if (separator <= 0) return undefined;
    const key = part.slice(0, separator).trim();
    if (fields.has(key)) return undefined;
    fields.set(key, part.slice(separator + 1).trim());
  }
  const timestamp = fields.get('t');
  const signature = fields.get('v1');
  if (timestamp === undefined || !/^\d{1,12}$/.test(timestamp)) return undefined;
  if (signature === undefined || !/^[0-9a-f]{64}$/.test(signature)) return undefined;
  return { timestamp: Number(timestamp), signature };
}

interface WebhookEventEnvelope {
  /** Stable per provider event; deduplicate redeliveries on it. */
  readonly id: string;
  readonly createdAt: string;
  readonly profileId: string;
  readonly accountId: string;
  /** True only for a sample sent by `webhooks.testWebhook`; its ids are prefixed `test_`. */
  readonly test: boolean;
}

export interface InstagramCommentCreatedEvent extends WebhookEventEnvelope {
  readonly type: 'comment.created';
  readonly platform: 'instagram';
  readonly data: {
    readonly commentId: string;
    readonly mediaId: string;
    readonly parentId: string | null;
    readonly text: string;
    readonly from: { readonly id: string | null; readonly username: string | null };
    /** True when the connected account wrote the comment itself. */
    readonly isSelf: boolean;
    /**
     * The kind of post commented on. Instagram: Meta's `media_product_type`, `FEED`, `REELS`,
     * `STORY` or `AD` (new values may appear). Facebook: `AD` for a post made for an ad and
     * never published to the Page, `FEED` for a published post. Null when the platform did not
     * say, and always null on TikTok.
     */
    readonly mediaProductType: string | null;
  };
}

export interface TikTokCommentCreatedEvent extends WebhookEventEnvelope {
  readonly type: 'comment.created';
  readonly platform: 'tiktok';
  readonly data: {
    readonly commentId: string;
    /** The TikTok video id. */
    readonly mediaId: string;
    readonly parentId: string | null;
    readonly text: string;
    /** `id` is TikTok's commenter id; `username` and `displayName` are null when TikTok did not return them. */
    readonly from: { readonly id: string | null; readonly username: string | null; readonly displayName: string | null };
    /** True when the connected account wrote the comment itself. */
    readonly isSelf: boolean;
    /**
     * The kind of post commented on. Instagram: Meta's `media_product_type`, `FEED`, `REELS`,
     * `STORY` or `AD` (new values may appear). Facebook: `AD` for a post made for an ad and
     * never published to the Page, `FEED` for a published post. Null when the platform did not
     * say, and always null on TikTok.
     */
    readonly mediaProductType: string | null;
  };
}

export interface FacebookCommentCreatedEvent extends WebhookEventEnvelope {
  readonly type: 'comment.created';
  readonly platform: 'facebook';
  readonly data: {
    readonly commentId: string;
    /** The Facebook post id. */
    readonly mediaId: string;
    readonly parentId: string | null;
    readonly text: string;
    /** `id` is the commenter's PSID; send them a private reply with `sendMessage({ body: { platform: 'facebook', recipient: { commentId } } })`. `username` is always null. Null when Meta withholds the author. */
    readonly from: { readonly id: string | null; readonly username: string | null; readonly name: string | null } | null;
    /** True when the Page wrote the comment itself. */
    readonly isSelf: boolean;
    /**
     * The kind of post commented on. Instagram: Meta's `media_product_type`, `FEED`, `REELS`,
     * `STORY` or `AD` (new values may appear). Facebook: `AD` for a post made for an ad and
     * never published to the Page, `FEED` for a published post. Null when the platform did not
     * say, and always null on TikTok.
     */
    readonly mediaProductType: string | null;
  };
}

export type CommentCreatedEvent = InstagramCommentCreatedEvent | TikTokCommentCreatedEvent | FacebookCommentCreatedEvent;

/** The platforms that send `message.postback`. */
export type MessagePostbackPlatform = 'instagram' | 'facebook';

export interface MessagePostbackEvent extends WebhookEventEnvelope {
  readonly type: 'message.postback';
  readonly platform: MessagePostbackPlatform;
  readonly data: {
    /** The person's Instagram- or Page-scoped id; reply with `sendMessage` (or `sendInstagramMessage({ recipient: { id: senderId } })`). */
    readonly senderId: string;
    readonly payload: string;
    readonly title: string | null;
    readonly messageId: string | null;
  };
}

/** The platforms that send `message.created`, `message.status`, `message.echo` and `message.reaction`. `message.deleted` comes from Instagram and Facebook only. */
export type MessageCreatedPlatform = 'instagram' | 'facebook' | 'whatsapp';
/** The platforms a webhook can be registered for, as `createWebhook({ body: { platform } })` accepts. */
export type WebhookPlatform = NonNullable<CreateWebhookBody['platform']>;

/**
 * `image`, `video`, `audio` and `file` are media; `sticker`; `share`, `reel`
 * and `post` are things shared from Instagram (including a post shared as a
 * card, which Meta sends as a template) or links shared on Messenger.
 * More types may be added: `parseWebhookEvent` reads a type this SDK version
 * does not know as `file`.
 */
export type MessageAttachmentType = 'image' | 'video' | 'audio' | 'file' | 'sticker' | 'share' | 'reel' | 'post';

export interface MessageCreatedAttachment {
  readonly type: MessageAttachmentType;
  /**
   * A link to the item. Null when the platform sent none (a post shared from a
   * private account), or when Adeli could not copy a WhatsApp file: `mediaId` is
   * then set, and `messages.getMessageMedia` copies it again.
   */
  readonly url: string | null;
  /** A shared item's title or caption, or a WhatsApp document's file name. */
  readonly title: string | null;
  /** The platform's id for the item: a reel's video id, a shared post's media id, a sticker id, or a WhatsApp media id. */
  readonly mediaId: string | null;
  /** A preview image for a shared item, when the platform sends one. Null from a server that predates the field. */
  readonly thumbnailUrl: string | null;
  /**
   * The platform's own name for the attachment type, lowercased (Instagram's
   * `ig_reel`, `template` or `story_mention`; WhatsApp's message type), or null.
   * Read it when `type` is too coarse. Null from a server that predates the field.
   */
  readonly providerType: string | null;
}

/**
 * An Instagram message about one of the account's stories: a `reply` to it, or a
 * `mention` of the account in someone else's story (which also arrives as a
 * `file` attachment). `id` and `url` may be null; the `url` expires.
 */
export interface MessageCreatedStory {
  readonly type: 'reply' | 'mention';
  readonly id: string | null;
  readonly url: string | null;
}

/** Who sent a message. */
export interface MessageSender {
  /** The IGSID, PSID or WhatsApp `wa_id` (digits only); reply to it with `sendMessage`. */
  readonly id: string;
  /** The Instagram username; null elsewhere, and when Meta does not share it. */
  readonly username: string | null;
  /** The display name, when the platform shares it. */
  readonly name: string | null;
  /** A copy of the profile picture that Adeli keeps. WhatsApp never shares one. */
  readonly avatarUrl: string | null;
}

export interface MessageCreatedData {
  /** The provider message id: an Instagram or Facebook `mid`, or a WhatsApp `wamid`. */
  readonly messageId: string;
  /** `<platform>:<counterparty id>`, scoped to `accountId`. Pass it to `listMessages` or `iterateConversation` to read the conversation. */
  readonly conversationKey: string;
  readonly from: MessageSender;
  /** Null for an attachment-only message. */
  readonly text: string | null;
  readonly attachments: readonly MessageCreatedAttachment[];
  readonly replyTo: { readonly messageId: string } | null;
  /** Set when an Instagram message replies to or mentions the account's story; null otherwise, and on Facebook and WhatsApp. */
  readonly story: MessageCreatedStory | null;
  /** False on `message.created`, true on `message.echo`. */
  readonly isEcho: boolean;
}

/** An inbound direct message. The account's own sends are never a `message.created`; they are `message.echo` events. */
export interface MessageCreatedEvent extends WebhookEventEnvelope {
  readonly type: 'message.created';
  readonly platform: MessageCreatedPlatform;
  readonly data: MessageCreatedData;
}

/** Where an echoed message was sent from: `api` through Adeli (the API, MCP or dashboard), `native_app` from the platform's app or another tool. */
export type MessageEchoSource = 'api' | 'native_app';

/** A message the account sent itself, in `message.created`'s shape. `from` is the account and `conversationKey` names the person it went to. */
export interface MessageEchoEvent extends WebhookEventEnvelope {
  readonly type: 'message.echo';
  readonly platform: MessageCreatedPlatform;
  readonly data: MessageCreatedData & { readonly isEcho: true; readonly source: MessageEchoSource };
}

/** `delivered` and `read` (Instagram reports reads only), or `failed` on WhatsApp. */
export type MessageStatusEventStatus = 'sent' | 'delivered' | 'read' | 'failed';

/** What happened to a message the account sent. A status never moves backwards. */
export interface MessageStatusEvent extends WebhookEventEnvelope {
  readonly type: 'message.status';
  readonly platform: MessageCreatedPlatform;
  readonly data: {
    readonly messageId: string;
    readonly conversationKey: string;
    readonly status: MessageStatusEventStatus;
    /** When the platform says it happened (ISO 8601). */
    readonly at: string;
    /** Meta's reason on a WhatsApp `failed`; null otherwise. */
    readonly error: { readonly code: number | null; readonly title: string | null; readonly message: string | null } | null;
  };
}

/** Someone unsent an Instagram message or deleted a Messenger message. */
export interface MessageDeletedEvent extends WebhookEventEnvelope {
  readonly type: 'message.deleted';
  readonly platform: 'instagram' | 'facebook';
  readonly data: { readonly messageId: string; readonly conversationKey: string };
}

/** Someone reacted to a message, or removed a reaction. */
export interface MessageReactionEvent extends WebhookEventEnvelope {
  readonly type: 'message.reaction';
  readonly platform: MessageCreatedPlatform;
  readonly data: {
    /** The message reacted to. */
    readonly messageId: string;
    readonly conversationKey: string;
    /** The emoji, or Meta's name for it; may be null on `unreact`. */
    readonly reaction: string | null;
    readonly action: 'react' | 'unreact';
    /** Whoever reacted: the person, or the account. */
    readonly from: { readonly id: string };
  };
}

/** An event type (or platform) this SDK version does not know yet. `eventType` keeps the wire `type`. */
export interface UnknownWebhookEvent extends WebhookEventEnvelope {
  readonly type: 'unknown';
  readonly eventType: string;
  readonly platform: string;
  readonly data: unknown;
}

export type WebhookEvent = CommentCreatedEvent | MessagePostbackEvent | MessageCreatedEvent | MessageEchoEvent | MessageStatusEvent | MessageDeletedEvent | MessageReactionEvent | UnknownWebhookEvent;
export type WebhookEventType = Exclude<WebhookEvent['type'], 'unknown'>;

type JsonRecord = Record<string, unknown>;
const isRecord = (value: unknown): value is JsonRecord => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNullableString = (value: unknown): value is string | null => value === null || typeof value === 'string';

function malformed(detail: string): never {
  throw new MalformedResponseError(`Malformed webhook event: ${detail}`);
}

function requireString(record: JsonRecord, key: string, where: string): string {
  const value = record[key];
  if (typeof value !== 'string') malformed(`${where}.${key} must be a string`);
  return value;
}

const MESSAGE_CREATED_PLATFORMS: readonly string[] = ['instagram', 'facebook', 'whatsapp'] satisfies readonly MessageCreatedPlatform[];
const MESSAGE_POSTBACK_PLATFORMS: readonly string[] = ['instagram', 'facebook'] satisfies readonly MessagePostbackPlatform[];
const MESSAGE_DELETED_PLATFORMS: readonly string[] = ['instagram', 'facebook'] satisfies readonly MessageDeletedEvent['platform'][];
const MESSAGE_ATTACHMENT_TYPES: readonly string[] = ['image', 'video', 'audio', 'file', 'sticker', 'share', 'reel', 'post'] satisfies readonly MessageAttachmentType[];
const MESSAGE_ECHO_SOURCES: readonly string[] = ['api', 'native_app'] satisfies readonly MessageEchoSource[];
const MESSAGE_STATUSES: readonly string[] = ['sent', 'delivered', 'read', 'failed'] satisfies readonly MessageStatusEventStatus[];
const MESSAGE_REACTION_ACTIONS: readonly string[] = ['react', 'unreact'] satisfies readonly MessageReactionEvent['data']['action'][];

/** A field a newer server added; an older server's missing field reads as null. */
function optionalNullableString(record: JsonRecord, key: string, where: string): string | null {
  return record[key] === undefined ? null : requireNullableString(record, key, where);
}

/** An attachment type this SDK version does not know reads as `file`, as the API documents. */
function parseMessageAttachment(value: unknown, index: number): MessageCreatedAttachment {
  const where = `data.attachments[${index}]`;
  if (!isRecord(value)) malformed(`${where} must be an object`);
  const type = requireString(value, 'type', where);
  return {
    type: MESSAGE_ATTACHMENT_TYPES.includes(type) ? type as MessageAttachmentType : 'file',
    url: requireNullableString(value, 'url', where),
    title: optionalNullableString(value, 'title', where),
    mediaId: optionalNullableString(value, 'mediaId', where),
    thumbnailUrl: optionalNullableString(value, 'thumbnailUrl', where),
    providerType: optionalNullableString(value, 'providerType', where),
  };
}

const MESSAGE_STORY_TYPES: readonly string[] = ['reply', 'mention'] satisfies readonly MessageCreatedStory['type'][];

/** Servers before story support send no `story`; that reads as null. */
function parseMessageStory(value: unknown): MessageCreatedStory | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) malformed('data.story must be an object or null');
  const type = requireString(value, 'type', 'data.story');
  if (!MESSAGE_STORY_TYPES.includes(type)) malformed('data.story.type must be reply or mention');
  return { type: type as MessageCreatedStory['type'], id: requireNullableString(value, 'id', 'data.story'), url: requireNullableString(value, 'url', 'data.story') };
}

function parseMessageCreatedData(data: unknown): MessageCreatedData {
  if (!isRecord(data)) malformed('data must be an object');
  const from = data.from;
  if (!isRecord(from)) malformed('data.from must be an object');
  if (!Array.isArray(data.attachments)) malformed('data.attachments must be an array');
  const replyTo = data.replyTo;
  if (replyTo !== null && !isRecord(replyTo)) malformed('data.replyTo must be an object or null');
  if (typeof data.isEcho !== 'boolean') malformed('data.isEcho must be a boolean');
  return {
    messageId: requireString(data, 'messageId', 'data'),
    conversationKey: requireString(data, 'conversationKey', 'data'),
    from: {
      id: requireString(from, 'id', 'data.from'),
      username: requireNullableString(from, 'username', 'data.from'),
      name: optionalNullableString(from, 'name', 'data.from'),
      avatarUrl: optionalNullableString(from, 'avatarUrl', 'data.from'),
    },
    text: requireNullableString(data, 'text', 'data'),
    attachments: data.attachments.map(parseMessageAttachment),
    replyTo: replyTo === null ? null : { messageId: requireString(replyTo, 'messageId', 'data.replyTo') },
    story: parseMessageStory(data.story),
    isEcho: data.isEcho,
  };
}

function parseMessageEchoData(data: unknown): MessageEchoEvent['data'] {
  const parsed = parseMessageCreatedData(data);
  if (parsed.isEcho !== true) malformed('data.isEcho must be true on message.echo');
  const source = requireString(data as JsonRecord, 'source', 'data');
  if (!MESSAGE_ECHO_SOURCES.includes(source)) malformed('data.source must be api or native_app');
  return { ...parsed, isEcho: true, source: source as MessageEchoSource };
}

function parseMessageStatusData(data: unknown): MessageStatusEvent['data'] {
  if (!isRecord(data)) malformed('data must be an object');
  const status = requireString(data, 'status', 'data');
  if (!MESSAGE_STATUSES.includes(status)) malformed('data.status must be sent, delivered, read or failed');
  const error = data.error ?? null;
  if (error !== null && !isRecord(error)) malformed('data.error must be an object or null');
  let parsedError: MessageStatusEvent['data']['error'] = null;
  if (error !== null) {
    const code = error.code ?? null;
    if (code !== null && typeof code !== 'number') malformed('data.error.code must be a number or null');
    parsedError = { code, title: optionalNullableString(error, 'title', 'data.error'), message: optionalNullableString(error, 'message', 'data.error') };
  }
  return {
    messageId: requireString(data, 'messageId', 'data'),
    conversationKey: requireString(data, 'conversationKey', 'data'),
    status: status as MessageStatusEventStatus,
    at: requireString(data, 'at', 'data'),
    error: parsedError,
  };
}

function parseMessageDeletedData(data: unknown): MessageDeletedEvent['data'] {
  if (!isRecord(data)) malformed('data must be an object');
  return { messageId: requireString(data, 'messageId', 'data'), conversationKey: requireString(data, 'conversationKey', 'data') };
}

function parseMessageReactionData(data: unknown): MessageReactionEvent['data'] {
  if (!isRecord(data)) malformed('data must be an object');
  const action = requireString(data, 'action', 'data');
  if (!MESSAGE_REACTION_ACTIONS.includes(action)) malformed('data.action must be react or unreact');
  const from = data.from;
  if (!isRecord(from)) malformed('data.from must be an object');
  return {
    messageId: requireString(data, 'messageId', 'data'),
    conversationKey: requireString(data, 'conversationKey', 'data'),
    reaction: requireNullableString(data, 'reaction', 'data'),
    action: action as MessageReactionEvent['data']['action'],
    from: { id: requireString(from, 'id', 'data.from') },
  };
}

function requireNullableString(record: JsonRecord, key: string, where: string): string | null {
  const value = record[key];
  if (!isNullableString(value)) malformed(`${where}.${key} must be a string or null`);
  return value;
}

/**
 * Parse a verified webhook body into a typed event. Known types are validated
 * field by field; an unrecognised type parses as `type: 'unknown'` so new event
 * types stay additive. Throws `MalformedResponseError` for invalid JSON, a
 * missing envelope field, or a known event whose data does not match.
 */
export function parseWebhookEvent(payload: WebhookPayload): WebhookEvent {
  let text: string;
  try { text = typeof payload === 'string' ? payload : new TextDecoder('utf-8', { fatal: true }).decode(payload); }
  catch { malformed('body is not valid UTF-8'); }
  let value: unknown;
  try { value = JSON.parse(text); }
  catch { malformed('body is not valid JSON'); }
  if (!isRecord(value)) malformed('body must be a JSON object');
  const envelope = {
    id: requireString(value, 'id', 'event'),
    createdAt: requireString(value, 'createdAt', 'event'),
    profileId: requireString(value, 'profileId', 'event'),
    accountId: requireString(value, 'accountId', 'event'),
    test: value.test === true,
  };
  const type = requireString(value, 'type', 'event');
  const platform = requireString(value, 'platform', 'event');
  const data = value.data;
  if (platform === 'tiktok' && type === 'comment.created') {
    if (!isRecord(data)) malformed('data must be an object');
    const from = data.from;
    if (!isRecord(from)) malformed('data.from must be an object');
    if (typeof data.isSelf !== 'boolean') malformed('data.isSelf must be a boolean');
    return { ...envelope, type, platform, data: {
      commentId: requireString(data, 'commentId', 'data'),
      mediaId: requireString(data, 'mediaId', 'data'),
      parentId: requireNullableString(data, 'parentId', 'data'),
      text: requireString(data, 'text', 'data'),
      from: {
        id: requireNullableString(from, 'id', 'data.from'),
        username: requireNullableString(from, 'username', 'data.from'),
        displayName: requireNullableString(from, 'displayName', 'data.from'),
      },
      isSelf: data.isSelf,
      mediaProductType: optionalNullableString(data, 'mediaProductType', 'data'),
    } };
  }
  if (platform === 'instagram' && type === 'comment.created') {
    if (!isRecord(data)) malformed('data must be an object');
    const from = data.from;
    if (!isRecord(from)) malformed('data.from must be an object');
    if (typeof data.isSelf !== 'boolean') malformed('data.isSelf must be a boolean');
    return { ...envelope, type, platform, data: {
      commentId: requireString(data, 'commentId', 'data'),
      mediaId: requireString(data, 'mediaId', 'data'),
      parentId: requireNullableString(data, 'parentId', 'data'),
      text: requireString(data, 'text', 'data'),
      from: { id: requireNullableString(from, 'id', 'data.from'), username: requireNullableString(from, 'username', 'data.from') },
      isSelf: data.isSelf,
      mediaProductType: optionalNullableString(data, 'mediaProductType', 'data'),
    } };
  }
  if (platform === 'facebook' && type === 'comment.created') {
    if (!isRecord(data)) malformed('data must be an object');
    const from = data.from ?? null;
    if (from !== null && !isRecord(from)) malformed('data.from must be an object or null');
    if (typeof data.isSelf !== 'boolean') malformed('data.isSelf must be a boolean');
    return { ...envelope, type, platform, data: {
      commentId: requireString(data, 'commentId', 'data'),
      mediaId: requireString(data, 'mediaId', 'data'),
      parentId: requireNullableString(data, 'parentId', 'data'),
      text: requireString(data, 'text', 'data'),
      from: from === null ? null : {
        id: requireNullableString(from, 'id', 'data.from'),
        username: optionalNullableString(from, 'username', 'data.from'),
        name: optionalNullableString(from, 'name', 'data.from'),
      },
      isSelf: data.isSelf,
      mediaProductType: optionalNullableString(data, 'mediaProductType', 'data'),
    } };
  }
  if (type === 'message.postback' && MESSAGE_POSTBACK_PLATFORMS.includes(platform)) {
    if (!isRecord(data)) malformed('data must be an object');
    return { ...envelope, type, platform: platform as MessagePostbackPlatform, data: {
      senderId: requireString(data, 'senderId', 'data'),
      payload: requireString(data, 'payload', 'data'),
      title: requireNullableString(data, 'title', 'data'),
      messageId: requireNullableString(data, 'messageId', 'data'),
    } };
  }
  if (type === 'message.created' && MESSAGE_CREATED_PLATFORMS.includes(platform)) {
    return { ...envelope, type, platform: platform as MessageCreatedPlatform, data: parseMessageCreatedData(data) };
  }
  if (type === 'message.echo' && MESSAGE_CREATED_PLATFORMS.includes(platform)) {
    return { ...envelope, type, platform: platform as MessageCreatedPlatform, data: parseMessageEchoData(data) };
  }
  if (type === 'message.status' && MESSAGE_CREATED_PLATFORMS.includes(platform)) {
    return { ...envelope, type, platform: platform as MessageCreatedPlatform, data: parseMessageStatusData(data) };
  }
  if (type === 'message.deleted' && MESSAGE_DELETED_PLATFORMS.includes(platform)) {
    return { ...envelope, type, platform: platform as MessageDeletedEvent['platform'], data: parseMessageDeletedData(data) };
  }
  if (type === 'message.reaction' && MESSAGE_CREATED_PLATFORMS.includes(platform)) {
    return { ...envelope, type, platform: platform as MessageCreatedPlatform, data: parseMessageReactionData(data) };
  }
  return { ...envelope, type: 'unknown', eventType: type, platform, data };
}
