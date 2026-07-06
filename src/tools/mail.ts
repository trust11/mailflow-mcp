import type { McpTool } from '../types.js';

// Builds a query string from an args object, skipping undefined/null values.
// Booleans and numbers are stringified as-is (MailFlow's routes accept them
// as plain query-string values, e.g. unreadOnly=true, limit=50).
function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const mailTools: McpTool[] = [
  {
    name: 'list_mail',
    description:
      'List email messages across all accounts (INBOX) or for one account/folder. Supports unread-only, threaded view, category filter (primary/newsletter/promotion/automated/social), and criticality filter. Paginated via limit/offset.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Restrict to this account (UUID). Omit to list across all enabled accounts (INBOX only).' },
        folder: { type: 'string', description: "Folder path, e.g. 'INBOX', 'Sent'. Only applies when accountId is given. Defaults to 'INBOX'." },
        limit: { type: 'number', description: 'Max messages to return (1-500). Default 50.' },
        offset: { type: 'number', description: 'Pagination offset. Default 0.' },
        unreadOnly: { type: 'boolean', description: 'Only return unread messages.' },
        threaded: { type: 'boolean', description: 'Group messages into threads and return one row per thread.' },
        category: { type: 'string', enum: ['primary', 'newsletter', 'promotion', 'automated', 'social'], description: 'Filter by MailFlow category.' },
        criticality: { type: 'string', description: "Filter by criticality category, or 'needs_review' for messages flagged for manual review." },
      },
    },
    handler: async (client, args) => client.request(`/api/mail/messages${toQueryString(args)}`),
  },
  {
    name: 'get_mail',
    description: 'Get a single message by ID, including headers/metadata (not the full body — use get_mail_body for that).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
      },
      required: ['id'],
    },
    handler: async (client, args) => client.request(`/api/mail/messages/${encodeURIComponent(String(args.id))}`),
  },
  {
    name: 'get_mail_thread',
    description: 'Get all messages belonging to a conversation thread (across folders, including Sent replies), ordered oldest first.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string', description: 'Thread key, as returned in the threaded list_mail response.' },
      },
      required: ['threadId'],
    },
    handler: async (client, args) => client.request(`/api/mail/thread/${encodeURIComponent(String(args.threadId))}`),
  },
  {
    name: 'get_mail_unread_counts',
    description: 'Get the current unread message count per account (INBOX) and the total across all accounts.',
    inputSchema: { type: 'object', properties: {} },
    handler: async (client) => client.request('/api/mail/unread-counts'),
  },
  {
    name: 'get_mail_body',
    description: 'Get the full HTML/text body and attachment list of a message. Fetches from IMAP and caches on first read if not already cached.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
        remoteImages: { type: 'boolean', description: 'If true, skip remote-image blocking and return the body with remote images intact.' },
      },
      required: ['id'],
    },
    handler: async (client, args) => {
      const { id, remoteImages } = args as { id: string; remoteImages?: boolean };
      const qs = remoteImages ? '?remoteImages=1' : '';
      return client.request(`/api/mail/messages/${encodeURIComponent(id)}/body${qs}`);
    },
  },
  {
    name: 'get_mail_headers',
    description: 'Get the full raw headers of a message, fetched live from IMAP.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
      },
      required: ['id'],
    },
    handler: async (client, args) => client.request(`/api/mail/messages/${encodeURIComponent(String(args.id))}/headers`),
  },
  {
    name: 'mark_mail_read',
    description: 'Mark a single message as read or unread.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
        read: { type: 'boolean', description: 'true = mark read, false = mark unread.' },
      },
      required: ['id', 'read'],
    },
    handler: async (client, args) => {
      const { id, read } = args as { id: string; read: boolean };
      return client.request(`/api/mail/messages/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        body: JSON.stringify({ read }),
      });
    },
  },
  {
    name: 'star_mail',
    description: 'Star or unstar a single message.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
        starred: { type: 'boolean', description: 'true = star, false = unstar.' },
      },
      required: ['id', 'starred'],
    },
    handler: async (client, args) => {
      const { id, starred } = args as { id: string; starred: boolean };
      return client.request(`/api/mail/messages/${encodeURIComponent(id)}/star`, {
        method: 'PATCH',
        body: JSON.stringify({ starred }),
      });
    },
  },
  {
    name: 'sync_mail',
    description: 'Trigger an immediate IMAP sync (INBOX) for one account, or all accounts if accountId is omitted. Runs in the background; returns immediately.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID. Omit to sync all accounts.' },
      },
    },
    handler: async (client, args) =>
      client.request('/api/mail/sync', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'sync_mail_folder',
    description: 'Trigger an on-demand IMAP sync for a specific folder of an account (e.g. when a folder has no locally cached messages yet).',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID.' },
        folder: { type: 'string', description: 'Folder path to sync.' },
      },
      required: ['accountId', 'folder'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/sync-folder', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'mark_all_mail_read',
    description: 'Mark all messages in a folder (default INBOX) as read, both in the database and on the IMAP server.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID.' },
        folder: { type: 'string', description: "Folder path. Defaults to 'INBOX'." },
      },
      required: ['accountId'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/mark-all-read', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'create_mail_folder',
    description: 'Create a new IMAP folder for an account, optionally as a subfolder of parentPath.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID.' },
        name: { type: 'string', description: 'Name of the new folder.' },
        parentPath: { type: 'string', description: 'Path of the parent folder, if creating a subfolder.' },
      },
      required: ['accountId', 'name'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/folders', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'delete_mail_folder',
    description: 'Permanently delete an IMAP folder (and all cached messages in it) for an account. Irreversible.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID.' },
        path: { type: 'string', description: 'Path of the folder to delete.' },
      },
      required: ['accountId', 'path'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/folders/delete', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'rename_mail_folder',
    description: 'Rename an IMAP folder for an account.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID.' },
        oldPath: { type: 'string', description: 'Current path of the folder.' },
        newName: { type: 'string', description: 'New name for the folder (last path component only).' },
      },
      required: ['accountId', 'oldPath', 'newName'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/folders/rename', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'empty_mail_folder',
    description: 'Delete all messages in a folder (e.g. emptying Trash), both on IMAP and locally. Irreversible.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Account UUID.' },
        path: { type: 'string', description: 'Path of the folder to empty.' },
      },
      required: ['accountId', 'path'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/folders/empty', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'bulk_mark_mail_read',
    description: 'Mark up to 500 messages as read or unread in one call, by ID.',
    inputSchema: {
      type: 'object',
      properties: {
        ids: { type: 'array', items: { type: 'string' }, description: 'Message UUIDs (max 500).' },
        read: { type: 'boolean', description: 'true = mark read, false = mark unread.' },
      },
      required: ['ids', 'read'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/messages/bulk-read', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'bulk_delete_mail',
    description: 'Delete up to 500 messages by ID in one call. Messages move to Trash (or are permanently deleted if already in Trash/Drafts). Irreversible once past Trash.',
    inputSchema: {
      type: 'object',
      properties: {
        ids: { type: 'array', items: { type: 'string' }, description: 'Message UUIDs (max 500).' },
      },
      required: ['ids'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/messages/bulk-delete', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'bulk_move_mail',
    description: 'Move up to 500 messages by ID into a destination folder in one call.',
    inputSchema: {
      type: 'object',
      properties: {
        ids: { type: 'array', items: { type: 'string' }, description: 'Message UUIDs (max 500).' },
        folder: { type: 'string', description: 'Destination folder path. Must already exist for each message\'s account.' },
      },
      required: ['ids', 'folder'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/messages/bulk-move', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'bulk_archive_mail',
    description: "Archive up to 500 messages by ID in one call (moves each to its account's configured Archive folder). Accounts without an Archive folder configured are reported in noArchiveFolder.",
    inputSchema: {
      type: 'object',
      properties: {
        ids: { type: 'array', items: { type: 'string' }, description: 'Message UUIDs (max 500).' },
      },
      required: ['ids'],
    },
    handler: async (client, args) =>
      client.request('/api/mail/messages/bulk-archive', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'snooze_mail',
    description: 'Snooze a message: move it to the Snoozed folder until a given date/time (max 30 days out), at which point it is restored to its original folder.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
        until: { type: 'string', description: 'ISO 8601 date/time to restore the message. Must be in the future and within 30 days.' },
      },
      required: ['id', 'until'],
    },
    handler: async (client, args) => {
      const { id, until } = args as { id: string; until: string };
      return client.request(`/api/mail/messages/${encodeURIComponent(id)}/snooze`, {
        method: 'POST',
        body: JSON.stringify({ until }),
      });
    },
  },
  {
    name: 'delete_mail',
    description: 'Delete a single message by ID. Moves it to Trash (or permanently deletes it if it is a draft or already in Trash). Irreversible once past Trash.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
      },
      required: ['id'],
    },
    handler: async (client, args) =>
      client.request(`/api/mail/messages/${encodeURIComponent(String(args.id))}`, { method: 'DELETE' }),
  },
  {
    name: 'mark_mail_spam',
    description: "Mark a message as spam: moves it to the account's spam/junk folder and records the decision for training.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
      },
      required: ['id'],
    },
    handler: async (client, args) =>
      client.request(`/api/mail/messages/${encodeURIComponent(String(args.id))}/spam`, { method: 'POST' }),
  },
  {
    name: 'mark_mail_ham',
    description: 'Mark a message as not-spam (ham): moves it back from the spam folder to the inbox and records the decision for training. Only valid for messages currently in a spam folder.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
      },
      required: ['id'],
    },
    handler: async (client, args) =>
      client.request(`/api/mail/messages/${encodeURIComponent(String(args.id))}/ham`, { method: 'POST' }),
  },
  {
    name: 'get_mail_category_counts',
    description: 'Get unread message counts per category and per criticality bucket for the INBOX, optionally scoped to one account.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'Restrict counts to this account (UUID). Omit for all accounts.' },
      },
    },
    handler: async (client, args) => client.request(`/api/mail/category-counts${toQueryString(args)}`),
  },
  {
    name: 'set_mail_category',
    description: "Manually override the category of a message (primary/newsletter/promotion/automated/social).",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
        category: { type: 'string', enum: ['primary', 'newsletter', 'promotion', 'automated', 'social'], description: 'New category.' },
      },
      required: ['id', 'category'],
    },
    handler: async (client, args) => {
      const { id, category } = args as { id: string; category: string };
      return client.request(`/api/mail/messages/${encodeURIComponent(id)}/category`, {
        method: 'PATCH',
        body: JSON.stringify({ category }),
      });
    },
  },
  {
    name: 'unsubscribe_mail',
    description: "Process the message's List-Unsubscribe header: performs an RFC 8058 one-click unsubscribe automatically if supported, otherwise returns the unsubscribe URL and/or mailto address for manual completion.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Message UUID.' },
      },
      required: ['id'],
    },
    handler: async (client, args) =>
      client.request(`/api/mail/messages/${encodeURIComponent(String(args.id))}/unsubscribe`, { method: 'POST' }),
  },
];
