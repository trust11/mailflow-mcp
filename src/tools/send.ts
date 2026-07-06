import type { McpTool } from '../types.js';

// MailFlow mounts send.js under '/api/mail' with the route itself defined as
// POST '/send' (see backend/src/index.js: app.use('/api/mail', sendRoutes)),
// so the effective endpoint is POST /api/mail/send — NOT /api/send.
//
// send.js exposes exactly one route (POST /send). Sending mail is a
// side-effecting operation (it dispatches a real SMTP message and appends it
// to the account's Sent folder), so this module intentionally offers a
// single, explicit tool rather than being split further.

export const sendTools: McpTool[] = [
  {
    name: 'send_email',
    description:
      'Send an email through one of the user\'s configured MailFlow accounts (or one of its aliases). ' +
      'Dispatches a real SMTP message and appends a copy to the account\'s Sent folder — this is a ' +
      'side-effecting, irreversible action. Supports replies (inReplyTo/references), quoted text, a ' +
      'per-send signature override, new file attachments (base64), and re-attaching files from an ' +
      'existing message (forwardedAttachments). Pass idempotencyKey to safely retry without sending twice.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: {
          type: 'string',
          description: 'ID of the MailFlow account to send from (must belong to the logged-in user).',
        },
        aliasId: {
          type: 'string',
          description: 'Optional ID of an alias on the account to use as the From identity instead of the account itself.',
        },
        to: {
          type: 'array',
          items: { type: 'string' },
          description: 'Recipient email addresses. Required, must contain at least one address.',
        },
        cc: {
          type: 'array',
          items: { type: 'string' },
          description: 'CC recipient email addresses.',
        },
        bcc: {
          type: 'array',
          items: { type: 'string' },
          description: 'BCC recipient email addresses.',
        },
        subject: {
          type: 'string',
          description: 'Email subject line.',
        },
        body: {
          type: 'string',
          description: 'Email body content (plain text, or HTML if bodyIsHtml is true).',
        },
        bodyIsHtml: {
          type: 'boolean',
          description: 'Whether "body" is HTML rather than plain text. Defaults to false.',
        },
        quotedBody: {
          type: 'string',
          description: 'Plain-text quoted content appended below the signature (e.g. the original message being replied to).',
        },
        quotedBodyHtml: {
          type: 'string',
          description: 'HTML quoted content appended below the signature. Falls back to quotedBody if omitted.',
        },
        inReplyTo: {
          type: 'string',
          description: 'Message-ID header of the message being replied to.',
        },
        references: {
          type: 'string',
          description: 'References header chain. Falls back to inReplyTo if omitted.',
        },
        attachments: {
          type: 'array',
          description: 'New file attachments to include. Combined size (with any forwardedAttachments) must not exceed 25 MB.',
          items: {
            type: 'object',
            properties: {
              filename: { type: 'string', description: 'Attachment filename. Required.' },
              content: { type: 'string', description: 'Base64-encoded file content. Required.' },
              contentType: { type: 'string', description: 'MIME type, defaults to application/octet-stream.' },
            },
            required: ['filename', 'content'],
          },
        },
        forwardedAttachments: {
          type: 'array',
          description: 'Attachments to re-attach from an existing message the user already has (e.g. when forwarding).',
          items: {
            type: 'object',
            properties: {
              messageId: { type: 'string', description: 'UUID of the source message that owns the attachment. Required.' },
              part: { type: 'string', description: 'MIME part identifier of the attachment within that message. Required.' },
            },
            required: ['messageId', 'part'],
          },
        },
        editedSignature: {
          type: 'string',
          description: 'HTML signature to use for this send only, overriding the account/alias default. Pass an empty string to send with no signature.',
        },
        priority: {
          type: 'string',
          enum: ['high', 'normal', 'low'],
          description: 'Email priority header. Defaults to normal.',
        },
        idempotencyKey: {
          type: 'string',
          description: 'Optional client-generated key (max 128 chars). Retrying the same key returns the original result instead of sending a duplicate email.',
        },
      },
      required: ['accountId', 'to'],
    },
    handler: async (client, args) => {
      const { idempotencyKey, ...body } = args as Record<string, unknown> & { idempotencyKey?: string };
      const headers: Record<string, string> = {};
      if (typeof idempotencyKey === 'string' && idempotencyKey.length > 0) {
        headers['x-idempotency-key'] = idempotencyKey;
      }
      return client.request('/api/mail/send', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
    },
  },
];
