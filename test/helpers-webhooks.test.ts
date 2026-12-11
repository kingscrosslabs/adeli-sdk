import { describe, expect, it } from 'vitest';
import { ConfigurationError, MalformedResponseError } from '@adeli/sdk';
import { parseWebhookEvent, verifyWebhookSignature } from '@adeli/sdk/helpers';

// Fixed vectors shared with adeli's lib/webhooks/signature.ts. Do not regenerate them here.
const secret = 'whsec_test_secret';
const t = 1793136000;
const eventBody = '{"id":"evt_1","type":"comment.created"}';
const eventSignature = '8abba3b3d617616caaa8aceac7f544546e407f2dd13caa94750e855d18571030';
const emptySignature = 'fb6126475a8948b0be6f64fb2ab49f6e733dd2392cd6caa1524cb64a8c4c7262';
const header = (v1: string, timestamp: number | string = t) => `t=${timestamp},v1=${v1}`;

describe('verifyWebhookSignature', () => {
  it('accepts the fixed vectors as a string or raw bytes', () => {
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t })).toBe(true);
    expect(verifyWebhookSignature({ payload: new TextEncoder().encode(eventBody), header: header(eventSignature), secret, now: t })).toBe(true);
    expect(verifyWebhookSignature({ payload: '', header: header(emptySignature), secret, now: t })).toBe(true);
    expect(verifyWebhookSignature({ payload: '', header: ` t=${t} , v1=${emptySignature} `, secret, now: t })).toBe(true);
  });

  it('rejects a bad signature, another secret, or a changed body', () => {
    expect(verifyWebhookSignature({ payload: eventBody, header: header(emptySignature), secret, now: t })).toBe(false);
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret: 'whsec_other', now: t })).toBe(false);
    expect(verifyWebhookSignature({ payload: `${eventBody} `, header: header(eventSignature), secret, now: t })).toBe(false);
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature, t + 1), secret, now: t })).toBe(false);
  });

  it('rejects a stale or future timestamp outside the tolerance', () => {
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t + 300 })).toBe(true);
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t + 301 })).toBe(false);
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t - 301 })).toBe(false);
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t + 3600, toleranceSeconds: 3600 })).toBe(true);
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t + 1, toleranceSeconds: 0 })).toBe(false);
    // The real clock is years past the vector timestamp.
    expect(verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret })).toBe(false);
  });

  it.each([
    null, undefined, '', 'garbage', `v1=${eventSignature}`, `t=${t}`, `t=,v1=${eventSignature}`, `t=abc,v1=${eventSignature}`,
    `t=-1,v1=${eventSignature}`, `t=${t}.5,v1=${eventSignature}`, header(eventSignature.slice(1)), header(eventSignature.toUpperCase()),
    header(`${eventSignature}00`), `t=${t},v1=${eventSignature},t=${t}`, `t=${t},,v1=${eventSignature}`, `t=${t};v1=${eventSignature}`,
  ])('rejects the malformed header %j', (value) => {
    expect(verifyWebhookSignature({ payload: eventBody, header: value, secret, now: t })).toBe(false);
  });

  it('ignores unknown header fields so new schemes stay additive', () => {
    expect(verifyWebhookSignature({ payload: eventBody, header: `${header(eventSignature)},v2=future`, secret, now: t })).toBe(true);
  });

  it('throws for a missing secret or an invalid tolerance', () => {
    expect(() => verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret: '', now: t })).toThrow(ConfigurationError);
    for (const toleranceSeconds of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => verifyWebhookSignature({ payload: eventBody, header: header(eventSignature), secret, now: t, toleranceSeconds })).toThrow(ConfigurationError);
    }
  });
});

const envelope = { id: 'evt_0123456789abcdef0123456789abcdef', createdAt: '2026-10-27T12:00:00.000Z', profileId: 'profile-1', platform: 'instagram', accountId: 'account-1' };
const commentData = { commentId: 'comment-1', mediaId: 'media-1', parentId: null, text: 'guide please', from: { id: 'igsid-1', username: 'person' }, isSelf: false, mediaProductType: 'FEED' };
const postbackData = { senderId: 'igsid-1', payload: 'send_link', title: 'Send it', messageId: null };

describe('parseWebhookEvent', () => {
  it('types comment.created and message.postback events', () => {
    const comment = parseWebhookEvent(JSON.stringify({ ...envelope, type: 'comment.created', data: commentData }));
    expect(comment).toEqual({ ...envelope, test: false, type: 'comment.created', data: commentData });
    if (comment.type !== 'comment.created' || comment.platform !== 'instagram') throw new Error('expected an Instagram comment.created');
    expect(comment.data.from.id).toBe('igsid-1');
    const postback = parseWebhookEvent(new TextEncoder().encode(JSON.stringify({ ...envelope, type: 'message.postback', data: postbackData })));
    expect(postback).toEqual({ ...envelope, test: false, type: 'message.postback', data: postbackData });
  });

  it("reads a comment's post kind, and null from an API that predates it", () => {
    const ad = parseWebhookEvent(JSON.stringify({ ...envelope, type: 'comment.created', data: { ...commentData, mediaProductType: 'AD' } }));
    if (ad.type !== 'comment.created') throw new Error('expected a comment.created');
    expect(ad.data.mediaProductType).toBe('AD');
    const older: Record<string, unknown> = { ...commentData };
    delete older.mediaProductType;
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'comment.created', data: older }))).toMatchObject({ data: { mediaProductType: null } });
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'comment.created', data: { ...commentData, mediaProductType: 7 } }))).toThrow(MalformedResponseError);
  });

  it('types a TikTok comment.created, with the commenter display name', () => {
    const tiktokData = { commentId: '7400000000000000001', mediaId: '7400000000000000000', parentId: null, text: 'love this', from: { id: 'tt-user-1', username: 'person', displayName: 'A Person' }, isSelf: false, mediaProductType: null };
    const event = parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'tiktok', type: 'comment.created', data: tiktokData }));
    expect(event).toEqual({ ...envelope, test: false, platform: 'tiktok', type: 'comment.created', data: tiktokData });
    if (event.type !== 'comment.created' || event.platform !== 'tiktok') throw new Error('expected a TikTok comment.created');
    expect(event.data.from.displayName).toBe('A Person');
    const unnamed = { ...tiktokData, from: { id: null, username: null, displayName: null } };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'tiktok', type: 'comment.created', data: unnamed }))).toMatchObject({ data: unnamed });
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'tiktok', type: 'comment.created', data: { ...tiktokData, from: { id: 'tt-user-1', username: 'person' } } }))).toThrow(MalformedResponseError);
  });

  it.each([
    ['instagram', 'instagram:17841400000000001', 'm_abc'],
    ['facebook', 'facebook:2468000000000001', 'm_def'],
    ['whatsapp', 'whatsapp:15555550123', 'wamid.HBgL'],
  ] as const)('types a %s message.created', (platform, key, messageId) => {
    const data = { messageId, conversationKey: key, from: { id: key.split(':')[1], username: null, name: 'Maya', avatarUrl: null }, text: 'Hi', attachments: [], replyTo: null, story: null, isEcho: false };
    const event = parseWebhookEvent(JSON.stringify({ ...envelope, platform, type: 'message.created', data }));
    expect(event).toEqual({ ...envelope, test: false, platform, type: 'message.created', data });
    if (event.type !== 'message.created') throw new Error('expected message.created');
    expect(event.data.conversationKey).toBe(key);
  });

  it('types message.created attachments, a null text, and a reply', () => {
    const attachments = (['image', 'video', 'audio', 'file', 'sticker', 'share', 'reel', 'post'] as const).map((type, index) => ({ type, url: index % 2 ? null : `https://cdn.example/${index}`, title: type === 'reel' ? 'Sunset' : null, mediaId: index % 2 ? `media-${index}` : null, thumbnailUrl: type === 'share' ? 'https://cdn.example/thumb.jpg' : null, providerType: type === 'share' ? 'template' : null }));
    const data = { messageId: 'm_2', conversationKey: 'instagram:1', from: { id: '1', username: 'maya.makes', name: 'Maya', avatarUrl: 'https://cdn.example/avatar.jpg' }, text: null, attachments, replyTo: { messageId: 'm_1' }, story: null, isEcho: false };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data }))).toEqual({ ...envelope, test: false, type: 'message.created', data });
  });

  it('reads an attachment type it does not know as file', () => {
    const data = { messageId: 'm_4', conversationKey: 'instagram:1', from: { id: '1', username: null, name: null, avatarUrl: null }, text: null, attachments: [{ type: 'hologram', url: 'https://cdn.example/h', title: null, mediaId: 'h-1', thumbnailUrl: null, providerType: 'hologram' }], replyTo: null, story: null, isEcho: false };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data }))).toMatchObject({ data: { attachments: [{ type: 'file', url: 'https://cdn.example/h', title: null, mediaId: 'h-1', thumbnailUrl: null, providerType: 'hologram' }] } });
  });

  it('reads an Instagram share sent as a template card', () => {
    const share = { type: 'share', url: 'https://www.instagram.com/p/abc/', title: 'Oscar AI', mediaId: null, thumbnailUrl: 'https://cdn.example/card.jpg', providerType: 'template' };
    const data = { messageId: 'm_7', conversationKey: 'instagram:1', from: { id: '1', username: null, name: null, avatarUrl: null }, text: null, attachments: [share], replyTo: null, story: null, isEcho: false };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data }))).toMatchObject({ data: { attachments: [share] } });
  });

  it('rejects a non-string thumbnailUrl or providerType', () => {
    for (const field of ['thumbnailUrl', 'providerType']) {
      const data = { messageId: 'm_8', conversationKey: 'instagram:1', from: { id: '1', username: null }, text: null, attachments: [{ type: 'share', url: null, [field]: 3 }], replyTo: null, story: null, isEcho: false };
      expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data }))).toThrow();
    }
  });

  it('reads the sender and attachment fields an older server omits as null', () => {
    const data = { messageId: 'm_5', conversationKey: 'whatsapp:1555', from: { id: '1555', username: null }, text: null, attachments: [{ type: 'image', url: null }], replyTo: null, story: null, isEcho: false };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'whatsapp', type: 'message.created', data }))).toMatchObject({
      data: { from: { id: '1555', username: null, name: null, avatarUrl: null }, attachments: [{ type: 'image', url: null, title: null, mediaId: null, thumbnailUrl: null, providerType: null }] },
    });
  });

  it('types message.echo with its source', () => {
    const data = { messageId: 'm_6', conversationKey: 'facebook:2468', from: { id: 'page-1', username: null, name: 'Acme', avatarUrl: null }, text: 'Thanks!', attachments: [], replyTo: null, story: null, isEcho: true, source: 'native_app' };
    const event = parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'facebook', type: 'message.echo', data }));
    expect(event).toEqual({ ...envelope, test: false, platform: 'facebook', type: 'message.echo', data });
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.echo', data: { ...data, source: 'elsewhere' } }))).toThrow(MalformedResponseError);
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.echo', data: { ...data, isEcho: false } }))).toThrow(MalformedResponseError);
  });

  it('types message.status, with a WhatsApp failure reason', () => {
    const read = { messageId: 'm_7', conversationKey: 'instagram:1', status: 'read', at: '2026-12-07T10:00:00.000Z', error: null };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.status', data: read }))).toEqual({ ...envelope, test: false, type: 'message.status', data: read });
    const failed = { messageId: 'wamid.1', conversationKey: 'whatsapp:1555', status: 'failed', at: '2026-12-07T10:00:00.000Z', error: { code: 131047, title: 'Re-engagement message', message: 'More than 24 hours have passed' } };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'whatsapp', type: 'message.status', data: failed }))).toEqual({ ...envelope, test: false, platform: 'whatsapp', type: 'message.status', data: failed });
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.status', data: { ...read, status: 'lost' } }))).toThrow(MalformedResponseError);
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.status', data: { ...read, error: { code: '131047' } } }))).toThrow(MalformedResponseError);
  });

  it('types message.deleted and message.reaction', () => {
    const deleted = { messageId: 'm_8', conversationKey: 'instagram:1' };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.deleted', data: deleted }))).toEqual({ ...envelope, test: false, type: 'message.deleted', data: deleted });
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'whatsapp', type: 'message.deleted', data: deleted }))).toMatchObject({ type: 'unknown', eventType: 'message.deleted' });
    const reaction = { messageId: 'm_8', conversationKey: 'whatsapp:1555', reaction: '❤️', action: 'react', from: { id: '1555' } };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'whatsapp', type: 'message.reaction', data: reaction }))).toEqual({ ...envelope, test: false, platform: 'whatsapp', type: 'message.reaction', data: reaction });
    const removed = { ...reaction, reaction: null, action: 'unreact' };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.reaction', data: removed }))).toMatchObject({ data: { reaction: null, action: 'unreact' } });
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.reaction', data: { ...reaction, action: 'love' } }))).toThrow(MalformedResponseError);
  });

  it('types a Facebook comment.created and message.postback', () => {
    const data = { commentId: '123_456', mediaId: '123_789', parentId: null, text: 'Price?', from: { id: 'psid-1', username: null, name: 'Sam' }, isSelf: false, mediaProductType: 'AD' };
    const comment = parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'facebook', type: 'comment.created', data }));
    expect(comment).toEqual({ ...envelope, test: false, platform: 'facebook', type: 'comment.created', data });
    if (comment.type !== 'comment.created' || comment.platform !== 'facebook') throw new Error('expected a Facebook comment.created');
    expect(comment.data.from?.name).toBe('Sam');
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'facebook', type: 'comment.created', data: { ...data, from: null } }))).toMatchObject({ data: { from: null } });
    const postback = parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'facebook', type: 'message.postback', data: postbackData }));
    expect(postback).toEqual({ ...envelope, test: false, platform: 'facebook', type: 'message.postback', data: postbackData });
  });

  it('types an Instagram story reply and mention, and reads a missing story as null', () => {
    const base = { messageId: 'm_3', conversationKey: 'instagram:1', from: { id: '1', username: null, name: null, avatarUrl: null }, text: 'So good', attachments: [], replyTo: null, isEcho: false };
    const reply = { ...base, story: { type: 'reply', id: '17900000000000077', url: 'https://cdn.example/s.mp4' } };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data: reply }))).toEqual({ ...envelope, test: false, type: 'message.created', data: reply });
    const mention = { ...base, text: null, attachments: [{ type: 'file', url: 'https://cdn.example/m.jpg' }], story: { type: 'mention', id: null, url: 'https://cdn.example/m.jpg' } };
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data: mention }))).toMatchObject({ data: { story: { type: 'mention', id: null } } });
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data: base }))).toMatchObject({ data: { story: null } });
  });

  it.each([
    ['a story with an unknown type', { story: { type: 'highlight', id: null, url: null } }],
    ['a non-object story', { story: 'reply' }],
    ['an attachment without a type', { attachments: [{ url: null }] }],
    ['a non-array attachments', { attachments: null }],
    ['a missing conversationKey', { conversationKey: undefined }],
    ['a null sender id', { from: { id: null, username: null } }],
    ['a malformed replyTo', { replyTo: { messageId: 7 } }],
    ['a non-boolean isEcho', { isEcho: 'false' }],
  ])('throws MalformedResponseError for a message.created with %s', (_label, change) => {
    const data = { messageId: 'm_1', conversationKey: 'instagram:1', from: { id: '1', username: null }, text: 'Hi', attachments: [], replyTo: null, isEcho: false, ...change };
    expect(() => parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.created', data }))).toThrow(MalformedResponseError);
  });

  it('keeps the test flag of a sample sent by testWebhook', () => {
    const sample = { ...envelope, id: 'evt_test_1', platform: 'tiktok', type: 'comment.created', test: true, data: { commentId: 'test_1', mediaId: 'test_0', parentId: null, text: 'Test comment from Adeli', from: { id: 'test_user', username: 'adeli.test', displayName: 'Adeli Test' }, isSelf: false } };
    expect(parseWebhookEvent(JSON.stringify(sample))).toMatchObject({ test: true, platform: 'tiktok', type: 'comment.created' });
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.received', test: true, data: {} }))).toMatchObject({ type: 'unknown', test: true });
  });

  it('parses an unrecognised type or platform as unknown instead of throwing', () => {
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, type: 'message.received', data: { anything: true } }))).toEqual({ ...envelope, test: false, type: 'unknown', eventType: 'message.received', data: { anything: true } });
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'youtube', type: 'comment.created', data: {} }))).toMatchObject({ type: 'unknown', eventType: 'comment.created', platform: 'youtube' });
    expect(parseWebhookEvent(JSON.stringify({ ...envelope, platform: 'tiktok', type: 'message.created', data: {} }))).toMatchObject({ type: 'unknown', eventType: 'message.created', platform: 'tiktok' });
  });

  it.each([
    ['invalid JSON', '{'],
    ['a non-object body', '[]'],
    ['a missing envelope field', JSON.stringify({ ...envelope, id: undefined, type: 'comment.created', data: commentData })],
    ['a known event with mismatched data', JSON.stringify({ ...envelope, type: 'comment.created', data: { ...commentData, isSelf: 'no' } })],
    ['a postback without a payload', JSON.stringify({ ...envelope, type: 'message.postback', data: { ...postbackData, payload: undefined } })],
  ])('throws MalformedResponseError for %s', (_label, body) => {
    expect(() => parseWebhookEvent(body)).toThrow(MalformedResponseError);
  });

  it('rejects bytes that are not UTF-8', () => {
    expect(() => parseWebhookEvent(new Uint8Array([0xff, 0xfe]))).toThrow(MalformedResponseError);
  });
});
