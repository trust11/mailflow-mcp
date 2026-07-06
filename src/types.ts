import type { MailflowClient } from './mailflowClient.js';

export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (client: MailflowClient, args: Record<string, unknown>) => Promise<unknown>;
}
