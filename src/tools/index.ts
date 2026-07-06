import type { McpTool } from '../types.js';
import { accountTools } from './accounts.js';
import { contactTools } from './contacts.js';
import { criticalityTools } from './criticality.js';
import { categoryTools } from './categories.js';
import { draftTools } from './draft.js';
import { mailTools } from './mail.js';
import { ruleTools } from './rules.js';
import { searchTools } from './search.js';
import { sendTools } from './send.js';

export const allTools: McpTool[] = [
  ...accountTools,
  ...contactTools,
  ...criticalityTools,
  ...categoryTools,
  ...draftTools,
  ...mailTools,
  ...ruleTools,
  ...searchTools,
  ...sendTools,
];
