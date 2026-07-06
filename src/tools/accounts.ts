import type { McpTool } from '../types.js';

export const accountTools: McpTool[] = [
  {
    name: 'list_accounts',
    description: 'List all email accounts configured in MailFlow for the logged-in user.',
    inputSchema: { type: 'object', properties: {} },
    handler: async (client) => client.request('/api/accounts'),
  },
];
