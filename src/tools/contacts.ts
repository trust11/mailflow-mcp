import type { McpTool } from '../types.js';

export const contactTools: McpTool[] = [
  {
    name: 'list_contacts',
    description:
      'List contacts in the address book of the logged-in user. Supports free-text search across name, email, organization and phone, and filtering by whether the contact was auto-created (from sent mail) or manually added. Results are paginated and sorted with manually-added contacts first, then by send count, then alphabetically.',
    inputSchema: {
      type: 'object',
      properties: {
        q: {
          type: 'string',
          description: 'Free-text search across display name, primary email, organization, all emails and phone numbers.',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of contacts to return (default 50, capped at 500).',
        },
        offset: {
          type: 'number',
          description: 'Number of contacts to skip for pagination (default 0).',
        },
        isAuto: {
          type: 'boolean',
          description: 'Filter to only auto-created contacts (true) or only manually-added contacts (false). Omit to return both.',
        },
      },
    },
    handler: async (client, args) => {
      const params = new URLSearchParams();
      if (typeof args.q === 'string' && args.q.trim()) params.set('q', args.q);
      if (typeof args.limit === 'number') params.set('limit', String(args.limit));
      if (typeof args.offset === 'number') params.set('offset', String(args.offset));
      if (typeof args.isAuto === 'boolean') params.set('is_auto', String(args.isAuto));
      const qs = params.toString();
      return client.request(`/api/contacts${qs ? `?${qs}` : ''}`);
    },
  },
  {
    name: 'get_contact',
    description:
      'Get a single contact by id, including additional detail not returned by list_contacts (photo data and raw vCard).',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'The contact id.',
        },
      },
      required: ['id'],
    },
    handler: async (client, args) => client.request(`/api/contacts/${encodeURIComponent(String(args.id))}`),
  },
  {
    name: 'create_contact',
    description:
      'Create a new contact in the default ("Personal") address book of the logged-in user. Either a display name or at least one email address is required.',
    inputSchema: {
      type: 'object',
      properties: {
        displayName: { type: 'string', description: 'Full display name of the contact.' },
        firstName: { type: 'string', description: 'First name.' },
        lastName: { type: 'string', description: 'Last name.' },
        emails: {
          type: 'array',
          description: 'Email addresses. The first entry becomes the primary email.',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', description: 'Label for the address, e.g. "work" or "home".' },
              value: { type: 'string', description: 'The email address.' },
            },
          },
        },
        phones: {
          type: 'array',
          description: 'Phone numbers.',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', description: 'Label for the number, e.g. "mobile" or "work".' },
              value: { type: 'string', description: 'The phone number.' },
            },
          },
        },
        organization: { type: 'string', description: 'Company or organization name.' },
        notes: { type: 'string', description: 'Free-text notes.' },
      },
    },
    handler: async (client, args) =>
      client.request('/api/contacts', {
        method: 'POST',
        body: JSON.stringify(args),
      }),
  },
  {
    name: 'update_contact',
    description:
      'Update fields of an existing contact by id. Only the fields provided are changed; omitted fields keep their current value. Marks the contact as manually-managed (no longer auto-created).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'The contact id.' },
        displayName: { type: 'string', description: 'Full display name of the contact.' },
        firstName: { type: 'string', description: 'First name.' },
        lastName: { type: 'string', description: 'Last name.' },
        emails: {
          type: 'array',
          description: 'Email addresses. The first entry becomes the primary email. Replaces the full list if provided.',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', description: 'Label for the address, e.g. "work" or "home".' },
              value: { type: 'string', description: 'The email address.' },
            },
          },
        },
        phones: {
          type: 'array',
          description: 'Phone numbers. Replaces the full list if provided.',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', description: 'Label for the number, e.g. "mobile" or "work".' },
              value: { type: 'string', description: 'The phone number.' },
            },
          },
        },
        organization: { type: 'string', description: 'Company or organization name.' },
        notes: { type: 'string', description: 'Free-text notes.' },
      },
      required: ['id'],
    },
    handler: async (client, args) => {
      const { id, ...body } = args;
      return client.request(`/api/contacts/${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
  },
  {
    name: 'delete_contact',
    description: 'Delete a contact by id. This permanently removes the contact from the address book.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'The contact id.' },
      },
      required: ['id'],
    },
    handler: async (client, args) =>
      client.request(`/api/contacts/${encodeURIComponent(String(args.id))}`, {
        method: 'DELETE',
      }),
  },
];
