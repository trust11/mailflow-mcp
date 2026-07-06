import type { McpTool } from '../types.js';

export const searchTools: McpTool[] = [
  {
    name: 'search_messages',
    description:
      'Search across all (or one) of the user\'s mail accounts using MailFlow\'s query syntax. ' +
      'Supports operators within the free-text query: from: to: subject: has:attachment(s) ' +
      'is:unread/read/starred after:YYYY-MM-DD before:YYYY-MM-DD, plus quoted values ' +
      '(e.g. from:"John Smith"). Remaining words are treated as free-text terms matched against ' +
      'sender, subject and body (full-text search). Read-only, rate-limited server-side to 20 ' +
      'searches per minute per user.',
    inputSchema: {
      type: 'object',
      properties: {
        q: {
          type: 'string',
          description:
            'Search query, e.g. "from:amazon subject:invoice hello world". Max 500 characters.',
        },
        accountId: {
          type: 'string',
          description:
            'Restrict the search to a single account ID. Omit to search across all of the user\'s enabled accounts.',
        },
        limit: {
          type: 'number',
          description: 'Max number of messages to return (1-200, default 50).',
        },
        offset: {
          type: 'number',
          description: 'Pagination offset (default 0).',
        },
      },
      required: ['q'],
    },
    handler: async (client, args) => {
      const params = new URLSearchParams();
      params.set('q', String(args.q ?? ''));
      if (args.accountId !== undefined) params.set('accountId', String(args.accountId));
      if (args.limit !== undefined) params.set('limit', String(args.limit));
      if (args.offset !== undefined) params.set('offset', String(args.offset));
      return client.request(`/api/search?${params.toString()}`);
    },
  },
  {
    name: 'suggest_contacts',
    description:
      'Autocomplete email contacts matching a partial name or address, for use when composing a ' +
      'message. Prioritizes contacts the user has previously sent to, then other known contacts, ' +
      'then senders seen in incoming mail (excluding obvious no-reply/bulk senders). Returns up ' +
      'to 10 matches. Read-only, rate-limited server-side to 20 requests per minute per user.',
    inputSchema: {
      type: 'object',
      properties: {
        q: {
          type: 'string',
          description: 'Partial name or email address to match (2-100 characters).',
        },
      },
      required: ['q'],
    },
    handler: async (client, args) => {
      const params = new URLSearchParams();
      params.set('q', String(args.q ?? ''));
      return client.request(`/api/search/contacts?${params.toString()}`);
    },
  },
];
