import type { McpTool } from '../types.js';

// MailFlows Kritisch-Erkennung ("criticality") klassifiziert eingehende Mails automatisch
// in eine von 6 festen Kategorien. Die Konfiguration (Provider, Schwellwert, Sender-Regeln)
// liegt hinter requireAdmin — der Service-Account, mit dem dieser MCP-Server sich einloggt,
// ist bewusst KEIN Admin, daher liefern die beiden Config-Tools hier bei Verifikation gegen
// den Service-Account einen 403 zurück. Das ist erwartet und kein Bug (siehe Task-Auftrag).
const CRITICALITY_CATEGORIES = [
  'rechnung',
  'server_alarm',
  'bewerbung',
  'behoerde_rav',
  'termin_frist',
  'unkritisch',
] as const;

const providerConfigSchema = {
  type: 'object',
  description:
    'Provider-Konfiguration für die KI-Klassifikation. apiKey unverändert lassen, indem der ' +
    'maskierte Platzhalter "••••••••" (wie von get_criticality_config zurückgegeben) erneut gesendet wird.',
  properties: {
    baseUrl: { type: 'string', description: 'Basis-URL des Providers (z.B. Ollama- oder Cloud-Endpunkt).' },
    apiKey: { type: 'string', description: 'API-Key im Klartext, oder "••••••••" um den bestehenden Key zu behalten.' },
    model: { type: 'string', description: 'Modellname beim Provider.' },
  },
};

export const criticalityTools: McpTool[] = [
  {
    name: 'get_criticality_config',
    description:
      'Liest die globale Konfiguration der Kritisch-Erkennung (aktiviert, Konfidenz-Schwellwert, ' +
      'Sender-Regeln, lokaler/Cloud-KI-Provider). Admin-Endpunkt — erfordert eine Admin-Session; ' +
      'mit einem Nicht-Admin-Account liefert MailFlow hier einen 403.',
    inputSchema: { type: 'object', properties: {} },
    handler: async (client) => client.request('/api/admin/criticality'),
  },
  {
    name: 'update_criticality_config',
    description:
      'Aktualisiert die globale Konfiguration der Kritisch-Erkennung (vollständiger Ersatz aller ' +
      'Felder). Admin-Endpunkt — erfordert eine Admin-Session; mit einem Nicht-Admin-Account liefert ' +
      'MailFlow hier einen 403.',
    inputSchema: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean', description: 'Kritisch-Erkennung ein-/ausschalten. Default true.' },
        confidenceThreshold: {
          type: 'number',
          description: 'Mindest-Konfidenz (0-1) ab der eine KI-Klassifikation übernommen wird. Default 0.7.',
        },
        senderRules: {
          type: 'array',
          description: 'Feste Zuordnungen Absender-Domain → Kategorie, umgehen die KI-Klassifikation.',
          items: {
            type: 'object',
            properties: {
              domain: { type: 'string', description: 'Absender-Domain, z.B. "post.ch".' },
              category: { type: 'string', enum: [...CRITICALITY_CATEGORIES] },
            },
            required: ['domain', 'category'],
          },
        },
        localProvider: providerConfigSchema,
        cloudProvider: providerConfigSchema,
      },
      required: ['senderRules'],
    },
    handler: async (client, args) =>
      client.request('/api/admin/criticality', {
        method: 'PATCH',
        body: JSON.stringify(args),
      }),
  },
  {
    name: 'run_criticality_backfill',
    description:
      'Stösst für ein Postfach einen Batch der rückwirkenden Kritisch-Klassifikation an (klassifiziert ' +
      'bestehende Mails ab dem Backfill-Cutoff-Datum, die noch keinen Eintrag in message_criticality haben). ' +
      'Muss ggf. mehrfach aufgerufen werden, bis get_criticality_backfill_progress total == done meldet.',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'ID des Postfachs (muss dem angemeldeten Benutzer gehören).' },
      },
      required: ['accountId'],
    },
    handler: async (client, args) =>
      client.request(`/api/criticality/backfill/${args.accountId}`, { method: 'POST' }),
  },
  {
    name: 'get_criticality_backfill_progress',
    description:
      'Liefert den Fortschritt des rückwirkenden Kritisch-Backfills für ein Postfach als ' +
      '{ total, done } (Anzahl Mails ab dem Backfill-Cutoff-Datum bzw. bereits klassifizierte davon).',
    inputSchema: {
      type: 'object',
      properties: {
        accountId: { type: 'string', description: 'ID des Postfachs (muss dem angemeldeten Benutzer gehören).' },
      },
      required: ['accountId'],
    },
    handler: async (client, args) =>
      client.request(`/api/criticality/backfill/${args.accountId}/progress`),
  },
];
