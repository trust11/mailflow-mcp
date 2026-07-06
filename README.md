# mailflow-mcp

MCP server exposing the [MailFlow](https://github.com/maathimself/mailflow) webmail API to LLMs — read/search/send mail, manage categories, rules, contacts, and MailFlow's AI-based criticality classification, directly as MCP tools.

See [`docs/design.md`](docs/design.md) for architecture and scope decisions.

## Setup

```bash
npm install
cp .env.example .env   # fill in MAILFLOW_URL / MAILFLOW_USERNAME / MAILFLOW_PASSWORD
npm run build
npm run dev
```

Point your MCP client (Claude Desktop, Claude Code, etc.) at `dist/index.js` via stdio.

## License

MIT — see [LICENSE](LICENSE).
