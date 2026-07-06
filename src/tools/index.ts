import type { McpTool } from '../types.js';
import { accountTools } from './accounts.js';

export const allTools: McpTool[] = [...accountTools];
