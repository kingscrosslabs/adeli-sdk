---
'@adeli/sdk': minor
---

Messaging parity across Instagram, Facebook and WhatsApp.

- New `messages` methods: `getMessageMedia` (a stored message's attachments, copying a failed WhatsApp file again), `reactToMessage` and `removeMessageReaction`, `sendConversationAction` (`typing_on`, `typing_off`, `mark_seen`) and `getMessagingUser` (name, username and picture of the person in a conversation).
- `sendMessage` and `sendInstagramMessage` take an `idempotencyKey` option: a repeat with the same body answers `200` with the first message. Bodies gain `replyTo`, an `attachment` (an `uploadId` or a `url`; `text` becomes optional on Instagram and Facebook), a WhatsApp media body with `caption`, and a Facebook `recipient` of `{ id }` or `{ commentId }` with up to three `buttons`. The response is the stored message, and `id` is Adeli's message id.
- Messages type `status` as `pending | sent | delivered | read | failed | received`, add `media` to `type`, and carry optional `attachments`. `createMediaUploads` accepts purpose `message_media` and platform `whatsapp`.
- Webhooks: `parseWebhookEvent` types `message.status`, `message.echo` (with `source`), `message.deleted` and `message.reaction`, Facebook `comment.created` and `message.postback`, and `from.name` and `from.avatarUrl` on message events. Attachments gain `title` and `mediaId`.

Breaking for exhaustive code: `MessageAttachmentType` adds `sticker`, `share`, `reel` and `post`, and Instagram reels and shares that arrived as `video` and `file` now arrive as `reel` and `share`. `parseWebhookEvent` reads an attachment type it does not know as `file` instead of throwing; give a `switch` over attachment or event types a `default`. Facebook `comment.created` events, which parsed as `unknown`, are now typed.
