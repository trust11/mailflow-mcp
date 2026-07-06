import type { McpTool } from '../types.js';

export const categoryTools: McpTool[] = [
  {
    name: 'list_categories',
    description:
      'List all category list sources (manual entries, built-in sets, URL subscriptions) configured for the logged-in user, plus the available built-in set names. Read-only — safe to call anytime.',
    inputSchema: { type: 'object', properties: {} },
    handler: async (client) => client.request('/api/categories/sources'),
  },
  {
    name: 'create_category_source',
    description:
      "Add a new category list source used to classify incoming mail (e.g. social/newsletter domains). sourceType 'manual' takes a domain or email address, 'builtin' takes the name of a built-in set (see list_categories for available names), 'url' takes an HTTPS URL to a plain-text domain list (fetched in the background).",
    inputSchema: {
      type: 'object',
      properties: {
        sourceType: {
          type: 'string',
          enum: ['manual', 'builtin', 'url'],
          description: 'Kind of source to add.',
        },
        value: {
          type: 'string',
          description:
            'For manual: a domain (example.com) or email address. For builtin: the built-in set name. For url: an HTTPS URL to a plain-text domain list.',
        },
        label: {
          type: 'string',
          description: 'Optional human-readable label for this source.',
        },
      },
      required: ['sourceType', 'value'],
    },
    handler: async (client, args) =>
      client.request('/api/categories/sources', {
        method: 'POST',
        body: JSON.stringify(args),
      }),
  },
  {
    name: 'set_category_source_enabled',
    description: 'Enable or disable an existing category list source without deleting it.',
    inputSchema: {
      type: 'object',
      properties: {
        sourceId: { type: 'string', description: 'ID of the category list source.' },
        enabled: { type: 'boolean', description: 'Whether the source should be active.' },
      },
      required: ['sourceId', 'enabled'],
    },
    handler: async (client, args) =>
      client.request(`/api/categories/sources/${args.sourceId}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: args.enabled }),
      }),
  },
  {
    name: 'delete_category_source',
    description: 'Permanently remove a category list source.',
    inputSchema: {
      type: 'object',
      properties: {
        sourceId: { type: 'string', description: 'ID of the category list source to delete.' },
      },
      required: ['sourceId'],
    },
    handler: async (client, args) =>
      client.request(`/api/categories/sources/${args.sourceId}`, { method: 'DELETE' }),
  },
  {
    name: 'refresh_category_source',
    description:
      "Re-fetch the domain list for a URL-based category source right now. Only valid for sources with sourceType 'url'.",
    inputSchema: {
      type: 'object',
      properties: {
        sourceId: { type: 'string', description: 'ID of the URL category list source to refresh.' },
      },
      required: ['sourceId'],
    },
    handler: async (client, args) =>
      client.request(`/api/categories/sources/${args.sourceId}/refresh`, { method: 'POST' }),
  },
  {
    name: 'recategorize_account_messages',
    description:
      'Trigger a background re-categorization pass over all existing messages of an email account, using the current category sources and rules. Returns immediately; the pass runs asynchronously and may take a while for large inboxes. Requires categorization to be enabled for the account.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'ID of the email account to re-categorize.' },
      },
      required: ['accountId'],
    },
    handler: async (client, args) =>
      client.request(`/api/categories/recategorize/${args.accountId}`, { method: 'POST' }),
  },
  {
    name: 'ai_classify_message',
    description:
      'Use AI to classify a single message into a category (e.g. primary, social, promotions) based on subject/sender/snippet, and persist the assigned category on the message. Fails if AI classification is unavailable.',
    inputSchema: {
      type: 'object',
      properties: {
        messageId: { type: 'string', description: 'UUID of the message to classify.' },
      },
      required: ['messageId'],
    },
    handler: async (client, args) =>
      client.request(`/api/categories/ai-classify/${args.messageId}`, { method: 'POST' }),
  },
];
