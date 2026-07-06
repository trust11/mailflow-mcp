import type { McpTool } from '../types.js';

export const draftTools: McpTool[] = [
  {
    name: 'save_draft',
    description:
      'Save an email draft to the IMAP Drafts folder of a MailFlow account. Builds a full RFC822 message ' +
      '(from account/alias name, To/Cc/Bcc, subject, body, optional signature and quoted reply text) and appends ' +
      'it to the Drafts folder. If existingUid and existingFolder are given, the previous draft is deleted only ' +
      'after the new one has been safely stored (use this to update/overwrite a draft you saved earlier).',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'number', description: 'Id of the MailFlow account the draft belongs to.' },
        aliasId: {
          type: 'number',
          description: 'Optional id of a sender alias on the account to use as From address/signature.',
        },
        to: {
          description: 'Recipient address, or array of addresses.',
          oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        },
        cc: {
          description: 'Cc address(es).',
          oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        },
        bcc: {
          description: 'Bcc address(es).',
          oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        },
        subject: { type: 'string', description: 'Subject line.' },
        body: { type: 'string', description: 'Message body (plain text, or HTML if bodyIsHtml is true).' },
        bodyIsHtml: {
          type: 'boolean',
          description: 'Whether "body" is HTML. Defaults to false (plain text, converted to simple HTML paragraphs).',
        },
        quotedBody: { type: 'string', description: 'Plain-text quoted reply content appended below the signature.' },
        quotedBodyHtml: { type: 'string', description: 'HTML quoted reply content appended below the signature.' },
        editedSignature: {
          type: 'string',
          description:
            'Overrides the account/alias signature for this draft. Pass an empty string to omit the signature entirely.',
        },
        existingUid: {
          type: 'number',
          description: 'UID of a previously saved draft to replace (deleted only after the new draft is stored).',
        },
        existingFolder: {
          type: 'string',
          description: 'IMAP folder path of the previously saved draft referenced by existingUid.',
        },
      },
      required: ['accountId'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/draft', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'delete_draft',
    description: 'Permanently delete a draft message by IMAP UID from the given account and folder.',
    inputSchema: {
      type: 'object',
      properties: {
        uid: { type: 'number', description: 'IMAP UID of the draft message.' },
        accountId: { type: 'number', description: 'Id of the MailFlow account the draft belongs to.' },
        folder: { type: 'string', description: 'IMAP folder path the draft currently resides in (e.g. its Drafts folder).' },
      },
      required: ['uid', 'accountId', 'folder'],
    },
    handler: async (client, args) => {
      const { uid, accountId, folder } = args as { uid: number; accountId: number; folder: string };
      const query = new URLSearchParams({ accountId: String(accountId), folder }).toString();
      return client.request(`/api/mail/draft/${uid}?${query}`, { method: 'DELETE' });
    },
  },
];
