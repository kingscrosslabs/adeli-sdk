import type { ApiResponse, RequestOptions } from '../core/types.js';
import type { OperationJsonBody as JsonBody, OperationPath as Path, OperationQuery as JsonQuery, OperationSuccessBody as SuccessBody } from '../core/generated.js';
import type { Transport } from '../core/transport.js';
import { operations } from '../operations.js';

export type MessagesQuery = JsonQuery<'listMessages'>;
export type ListMessagesQuery = MessagesQuery;
export type SendMessageBody = JsonBody<'sendMessage'>;
export type MessagesResponse = SuccessBody<'listMessages'>;
/** A stored direct message. `conversationKey` (`<platform>:<counterparty id>`) identifies its conversation within `accountId`. */
export type Message = MessagesResponse['messages'][number];
/** The Instagram story a message replies to (`reply`) or mentions the account in (`mention`). Same shape as `message.created`'s `data.story`. */
export type MessageStory = NonNullable<Message['story']>;
export type SentMessage = SuccessBody<'sendMessage'>;
export type SendInstagramMessageBody = JsonBody<'sendInstagramMessage'>;
export type SentInstagramMessage = SuccessBody<'sendInstagramMessage'>;
export type GetInstagramUserPath = Path<'getInstagramUser'>;
export type GetInstagramUserQuery = JsonQuery<'getInstagramUser'>;
export type InstagramUserResponse = SuccessBody<'getInstagramUser'>;
/** Someone who messaged an Instagram account. `isFollowing` is whether they follow it; null when Instagram does not say. */
export type InstagramMessagingUser = InstagramUserResponse['user'];
export type GetInstagramConversationPath = Path<'getInstagramConversation'>;
export type GetInstagramConversationQuery = JsonQuery<'getInstagramConversation'>;
export type InstagramConversationResponse = SuccessBody<'getInstagramConversation'>;
/** One message of an Instagram conversation read live. `direction` is `outbound` when the connected account sent it. */
export type InstagramConversationMessage = InstagramConversationResponse['messages'][number];
/**
 * Media or a shared item on a stored message, as `message.created` carries it.
 * `type` may gain values: treat one you do not recognise as `file`.
 */
export type MessageAttachment = NonNullable<Message['attachments']>[number];
/** `image`, `video`, `audio` and `file` are media; `sticker`; `share`, `reel` and `post` are shared content. */
export type MessageAttachmentKind = MessageAttachment['type'];
/** `received` for inbound messages; an outbound message moves from `pending` or `sent` to `delivered` and `read`, or to `failed`. */
export type MessageStatus = Message['status'];
/** One file to send: a staged `uploadId` (from `createMediaUploads` with purpose `message_media`) or a public https `url`. */
export type SendMessageAttachment = NonNullable<Extract<SendMessageBody, { readonly platform: 'whatsapp'; readonly attachment: unknown }>['attachment']>;
/** Who a Facebook message goes to: a PSID, `{ id }`, or `{ commentId }` for a private reply to that comment's author. */
export type FacebookMessageRecipient = Extract<SendMessageBody, { readonly platform: 'facebook' }>['recipient'];
/** Up to three postback or url buttons, sent with a Facebook message's text as a button template. */
export type FacebookMessageButton = NonNullable<Extract<SendMessageBody, { readonly platform: 'facebook' }>['buttons']>[number];
export interface SendMessageOptions extends RequestOptions {
  /**
   * A stable key makes the send safe to repeat for 24 hours: the same key and
   * body answer `200` with the first response and send nothing, a different
   * body answers `409 idempotency_conflict`, and a key whose first request is
   * still running answers `409 idempotency_in_progress`. A send is never
   * retried automatically, with or without a key.
   */
  readonly idempotencyKey?: string | undefined;
}
export type GetMessageMediaPath = Path<'getMessageMedia'>;
export type GetMessageMediaQuery = JsonQuery<'getMessageMedia'>;
/** A stored message's attachments, with WhatsApp copies made again where the first copy failed. */
export type MessageMediaResponse = SuccessBody<'getMessageMedia'>;
export type ReactToMessagePath = Path<'reactToMessage'>;
export type ReactToMessageBody = JsonBody<'reactToMessage'>;
export type RemoveMessageReactionPath = Path<'removeMessageReaction'>;
export type RemoveMessageReactionQuery = JsonQuery<'removeMessageReaction'>;
/** The message reacted to (`providerId` is the platform's id) and what was done: `react` with the `reaction`, or `unreact`. */
export type MessageReactionResponse = SuccessBody<'reactToMessage'>;
export type SendConversationActionPath = Path<'sendConversationAction'>;
export type SendConversationActionBody = JsonBody<'sendConversationAction'>;
/** `typing_on`, `typing_off` or `mark_seen`. */
export type ConversationAction = SendConversationActionBody['action'];
export type ConversationActionResponse = SuccessBody<'sendConversationAction'>;
export type GetMessagingUserPath = Path<'getMessagingUser'>;
export type GetMessagingUserQuery = JsonQuery<'getMessagingUser'>;
export type MessagingUserResponse = SuccessBody<'getMessagingUser'>;
/** Someone who messaged an Instagram, Facebook or WhatsApp account. Any field but `id` is null when the platform does not share it. */
export type MessagingUser = MessagingUserResponse['user'];

export class MessagesResource {
  constructor(private readonly transport: Transport) {}
  /**
   * List messages. With `conversationKey` (which requires `accountId`), one
   * conversation: the newest `limit` messages (default 50, at most 100) before
   * `cursor`, oldest first, and `nextCursor` toward older messages. To walk a
   * whole conversation, use `iterateConversation` from `@adeli/sdk/helpers`.
   * With `storyId` (a message's `story.id`), only the inbound Instagram replies
   * to that story; each reply's `sender` is the IGSID to message back.
   */
  listMessages(args: { readonly query?: MessagesQuery } = {}, options: RequestOptions = {}): Promise<ApiResponse<MessagesResponse>> {
    return this.transport.request({ operation: operations.listMessages, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Send a DM and return the stored message (`201`, or `200` for an
   * `idempotencyKey` replay). Instagram and Facebook take `text`, an
   * `attachment`, or both; Facebook's `recipient` may be `{ commentId }` for a
   * private reply and its text may carry up to three `buttons`. WhatsApp takes an
   * approved `template`, free `text`, or an `attachment` with an optional
   * `caption` inside the 24-hour window (409 `window_closed` outside it). Any
   * body may set `replyTo: { messageId }` to quote an earlier message.
   */
  sendMessage(args: { readonly body: SendMessageBody }, options: SendMessageOptions = {}): Promise<ApiResponse<SentMessage>> {
    return this.transport.request({ operation: operations.sendMessage, body: args.body, idempotencyKey: options.idempotencyKey, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** Send an Instagram DM, with buttons or an `attachment`, and return the stored message (`201`, or `200` for an `idempotencyKey` replay). */
  sendInstagramMessage(args: { readonly body: SendInstagramMessageBody }, options: SendMessageOptions = {}): Promise<ApiResponse<SentInstagramMessage>> {
    return this.transport.request({ operation: operations.sendInstagramMessage, body: args.body, idempotencyKey: options.idempotencyKey, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Read a stored message's attachments by its Adeli `id`. A WhatsApp file
   * whose first copy failed (`url: null` with a `mediaId`) is copied again.
   * An unknown message is 404 `message_not_found`.
   */
  getMessageMedia(args: { readonly path: GetMessageMediaPath; readonly query?: GetMessageMediaQuery }, options: RequestOptions = {}): Promise<ApiResponse<MessageMediaResponse>> {
    return this.transport.request({ operation: operations.getMessageMedia, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** React to a message with an emoji (`reaction`). `messageId` is the message's Adeli `id` or its platform id. Never retried. */
  reactToMessage(args: { readonly path: ReactToMessagePath; readonly body: ReactToMessageBody }, options: RequestOptions = {}): Promise<ApiResponse<MessageReactionResponse>> {
    return this.transport.request({ operation: operations.reactToMessage, path: args.path, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** Remove the account's reaction from a message. Never retried. */
  removeMessageReaction(args: { readonly path: RemoveMessageReactionPath; readonly query?: RemoveMessageReactionQuery }, options: RequestOptions = {}): Promise<ApiResponse<MessageReactionResponse>> {
    return this.transport.request({ operation: operations.removeMessageReaction, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /** Show or hide a typing indicator (`typing_on`, `typing_off`) or mark a conversation seen (`mark_seen`). `conversationKey` is a message's or event's. */
  sendConversationAction(args: { readonly path: SendConversationActionPath; readonly body: SendConversationActionBody }, options: RequestOptions = {}): Promise<ApiResponse<ConversationActionResponse>> {
    return this.transport.request({ operation: operations.sendConversationAction, path: args.path, body: args.body, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Read someone who has messaged an Instagram, Facebook or WhatsApp account:
   * `username`, `name` and `avatarUrl`, each null when the platform does not
   * share it. `userId` is a `message.created` `from.id`.
   */
  getMessagingUser(args: { readonly path: GetMessagingUserPath; readonly query: GetMessagingUserQuery }, options: RequestOptions = {}): Promise<ApiResponse<MessagingUserResponse>> {
    return this.transport.request({ operation: operations.getMessagingUser, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Read someone who has messaged an Instagram account, live, with whether they
   * follow it (`user.isFollowing`). `igsid` is a `message.created` `from.id` or a
   * `message.postback` `senderId`. Instagram answers only after the person has
   * messaged the account or tapped one of its buttons: before that, 409
   * `user_consent_required`. An unknown id is 404 `user_not_found`.
   */
  getInstagramUser(args: { readonly path: GetInstagramUserPath; readonly query: GetInstagramUserQuery }, options: RequestOptions = {}): Promise<ApiResponse<InstagramUserResponse>> {
    return this.transport.request({ operation: operations.getInstagramUser, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
  /**
   * Read the newest messages (`limit`, default 5, at most 20) of an Instagram
   * account's conversation with one person, live, newest first. `igsid` is a
   * `message.created` `from.id`, a `message.postback` `senderId`, or the id you
   * messaged. A postback button tap also appears as an inbound message whose
   * text is the button's title, so this finds a tap whose webhook never came.
   * No conversation is `conversationId: null` and `messages: []`. Never cached.
   */
  getInstagramConversation(args: { readonly path: GetInstagramConversationPath; readonly query: GetInstagramConversationQuery }, options: RequestOptions = {}): Promise<ApiResponse<InstagramConversationResponse>> {
    return this.transport.request({ operation: operations.getInstagramConversation, path: args.path, query: args.query, signal: options.signal, timeoutMs: options.timeoutMs });
  }
}
