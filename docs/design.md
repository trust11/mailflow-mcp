# mailflow-mcp — Design

## Ziel

Ein eigenständiger, Open-Source MCP-Server, der MailFlows REST-API als MCP-Tools bereitstellt, damit ein LLM (Claude etc.) MailFlow-Postfächer direkt lesen/verwalten kann — inklusive der MailFlow-eigenen Features (Kritisch-Erkennung, Kategorien, Regeln), nicht nur rohes IMAP/SMTP.

## Tech-Stack

- **Node.js + TypeScript**, `@modelcontextprotocol/sdk` (offizielles MCP-SDK) — passt zum bestehenden MailFlow-Stack (auch Node.js), keine Sprachbrüche.
- Kommunikation mit MailFlow ausschliesslich über dessen bestehende HTTP-API (`fetch`), keine direkte DB-Anbindung — der MCP-Server ist ein reiner API-Client, unabhängig vom MailFlow-Repo.

## Auth

MailFlow nutzt Session-Cookies (`POST /api/auth/login` → `Set-Cookie`). Der MCP-Server:
- Loggt sich beim Start einmalig ein (Zugangsdaten via Umgebungsvariablen `MAILFLOW_URL`, `MAILFLOW_USERNAME`, `MAILFLOW_PASSWORD`, niemals hartcodiert).
- Hält die Session-Cookie im Prozessspeicher, erneuert sie bei Ablauf automatisch (Re-Login bei 401).
- Passwort wird nie geloggt oder in Tool-Outputs zurückgegeben.

## Scope — welche Routen werden abgedeckt

MailFlow hat 18 Routen-Dateien. Bewusste Sicherheits-Entscheidung: **Nicht jede Route wird 1:1 als MCP-Tool freigegeben.** Admin-/Sicherheits-kritische Endpunkte werden ausgeklammert, weil ein LLM mit Tool-Zugriff darauf (z.B. SSO-Provider ändern, Nutzer anlegen/löschen, 2FA deaktivieren) ein reales Sicherheitsrisiko wäre — das widerspricht dem Zweck (Mail-Assistenz), nicht der Kernaufgabe.

**Abgedeckt (MCP-Tools):**
- `mail.js` — Mails auflisten/lesen/verschieben/löschen/markieren
- `search.js` — Mail-Suche
- `send.js` / `draft.js` — Mails senden/Entwürfe verwalten
- `accounts.js` — Postfach-Liste lesen (keine Zugangsdaten-Verwaltung)
- `categories.js` — Kategorien lesen/setzen
- `criticality.js` — unsere Kritisch-Erkennung: Konfiguration lesen, Klassifikationen abfragen/filtern
- `rules.js` — Regeln lesen/verwalten
- `contacts.js` — Kontakte lesen/verwalten
- `carddav.js`, `todoist.js`, `integrations.js` — bestehende Integrationen, sofern rein lesend/funktional (keine Secrets-Verwaltung)

**Bewusst ausgeklammert (kein MCP-Tool):**
- `auth.js` (Login/Logout/2FA/Passwort/Profil-Sicherheit)
- `admin.js` (Nutzerverwaltung, System-Settings)
- `oauth.js`, `oidc.js` (SSO-/OAuth-Provider-Konfiguration)
- `totp.js` (2FA-Secrets)
- `blockList.js` — administrative Sperrliste, niedrige Priorität, kann später ergänzt werden

## Architektur

```
src/
  index.ts           — MCP-Server-Einstieg, Tool-Registrierung
  mailflowClient.ts  — HTTP-Client (Login, Cookie-Jar, Retry bei 401)
  tools/
    mail.ts
    search.ts
    send.ts
    accounts.ts
    categories.ts
    criticality.ts
    rules.ts
    contacts.ts
    integrations.ts
  types.ts           — Response-Typen, aus MailFlows Route-Handlern abgeleitet
```

Jede `tools/*.ts`-Datei exportiert eine Liste von MCP-Tool-Definitionen (Name, Beschreibung, JSON-Schema, Handler), die in `index.ts` registriert werden.

## Verifikation

Da eine lokale MailFlow-Instanz bereits läuft (`https://localhost:8443`, Docker), wird jedes Tool nach Implementierung gegen die echte, laufende Instanz getestet (nicht nur gemockt) — Login, Aufruf, Antwort-Form prüfen.

## Lizenz & Repo (Annahme, dem User noch zur Bestätigung vorzulegen)

MIT-Lizenz, Repo `github.com/trust11/mailflow-mcp` — noch nicht gepusht, wartet auf Bestätigung vor Veröffentlichung.
