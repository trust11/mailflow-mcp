import type { McpTool } from '../types.js';

// Shared JSON-Schema fragments for rule conditions/actions, matching the shapes
// validated server-side in mailflow/backend/src/routes/rules.js
// (validateConditions / normalizeActions).
const conditionSchema = {
  type: 'object',
  properties: {
    field: {
      type: 'string',
      enum: ['from', 'to', 'subject', 'body', 'header', 'has_attachment'],
      description:
        'Field to match against. "from"/"to"/"subject"/"body"/"header" require a non-empty value; "has_attachment" needs no value.',
    },
    value: {
      type: 'string',
      description: 'Match value. Required (non-empty) for from/to/subject/body/header.',
    },
    headerName: {
      type: 'string',
      description: 'Header name to inspect. Required when field is "header".',
    },
  },
  required: ['field'],
};

const actionSchema = {
  type: 'object',
  properties: {
    type: {
      type: 'string',
      enum: ['move', 'archive', 'delete', 'mark_read', 'mark_unread', 'star', 'flag'],
      description:
        'Action to perform when the rule matches. Only one destination action (move/archive/delete) is kept per rule.',
    },
    value: {
      type: 'string',
      description: 'Destination folder path. Only used when type is "move".',
    },
  },
  required: ['type'],
};

export const ruleTools: McpTool[] = [
  {
    name: 'list_rules',
    description:
      "List all inbox rules for the logged-in user, ordered by priority. Each rule contains its conditions, condition logic (AND/OR), actions, and whether it's enabled.",
    inputSchema: { type: 'object', properties: {} },
    handler: async (client) => client.request('/api/rules'),
  },
  {
    name: 'create_rule',
    description:
      'Create a new inbox rule. Conditions and actions are arrays (see schema). If accountId is omitted, the rule applies to all accounts (in which case "move" actions are not allowed, since a destination folder needs a specific account).',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Human-readable name for the rule.' },
        accountId: {
          type: 'string',
          description: 'Email account this rule applies to. Omit to apply to all accounts.',
        },
        conditionLogic: {
          type: 'string',
          enum: ['AND', 'OR'],
          description: 'How multiple conditions are combined. Defaults to AND.',
        },
        conditions: {
          type: 'array',
          items: conditionSchema,
          description: 'List of match conditions.',
        },
        actions: {
          type: 'array',
          items: actionSchema,
          description: 'List of actions to run when the rule matches.',
        },
        enabled: { type: 'boolean', description: 'Whether the rule is active. Defaults to true.' },
        stopProcessing: {
          type: 'boolean',
          description: 'If true, stop evaluating further rules once this one matches.',
        },
      },
      required: ['conditions', 'actions'],
    },
    handler: async (client, args) =>
      client.request('/api/rules', { method: 'POST', body: JSON.stringify(args) }),
  },
  {
    name: 'update_rule',
    description:
      'Update an existing inbox rule by id. Replaces name, account, condition logic, conditions, actions, enabled and stopProcessing — same validation rules as create_rule apply.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'ID of the rule to update.' },
        name: { type: 'string', description: 'Human-readable name for the rule.' },
        accountId: {
          type: 'string',
          description: 'Email account this rule applies to. Omit to apply to all accounts.',
        },
        conditionLogic: {
          type: 'string',
          enum: ['AND', 'OR'],
          description: 'How multiple conditions are combined. Defaults to AND.',
        },
        conditions: {
          type: 'array',
          items: conditionSchema,
          description: 'List of match conditions.',
        },
        actions: {
          type: 'array',
          items: actionSchema,
          description: 'List of actions to run when the rule matches.',
        },
        enabled: { type: 'boolean', description: 'Whether the rule is active. Defaults to true.' },
        stopProcessing: {
          type: 'boolean',
          description: 'If true, stop evaluating further rules once this one matches.',
        },
      },
      required: ['id', 'conditions', 'actions'],
    },
    handler: async (client, args) => {
      const { id, ...body } = args;
      return client.request(`/api/rules/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    },
  },
  {
    name: 'delete_rule',
    description: 'Delete an inbox rule by id.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'ID of the rule to delete.' },
      },
      required: ['id'],
    },
    handler: async (client, args) => client.request(`/api/rules/${args.id}`, { method: 'DELETE' }),
  },
  {
    name: 'reorder_rules',
    description:
      'Set the evaluation priority/order of inbox rules by supplying the full list of rule ids in the desired order. All ids must belong to the logged-in user.',
    inputSchema: {
      type: 'object',
      properties: {
        ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'All rule ids, in the desired evaluation order.',
        },
      },
      required: ['ids'],
    },
    handler: async (client, args) =>
      client.request('/api/rules/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ ids: args.ids }),
      }),
  },
  {
    name: 'run_rules',
    description:
      'Run all enabled inbox rules now against existing inbox messages, either for one account or for every account of the logged-in user. Returns how many messages were processed and how many matched a rule.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: {
          type: 'string',
          description: 'Restrict the run to this account. Omit to run for all of the user’s accounts.',
        },
      },
    },
    handler: async (client, args) =>
      client.request('/api/rules/run', { method: 'POST', body: JSON.stringify(args) }),
  },
];
