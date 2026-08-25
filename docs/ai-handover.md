# AI-Handover — mailflow-mcp

> **Zweck:** Einstiegsdokument für eine neue Session/einen neuen Agenten. Was ist das, wo steht
> es, was wurde entschieden und warum, was ist offen. **Alle Pfade relativ zum Repository-Root.**
>
> Stand: 2026-08-25 · Branch `master` (`9fd8c72`)
>
> Nachbardokumente: `docs/design.md` = Architektur- und Umfangsentscheide · `README.md` =
> Einrichtung. **Diese Datei** = Gesamtbild.

---

## 1. Ziel und aktueller Stand

**Was das Repo ist:** Ein MCP-Server, der die MailFlow-Webmail-API für Sprachmodelle
zugänglich macht — Mail lesen, suchen, senden, dazu Kategorien, Regeln, Kontakte und MailFlows
KI-gestützte Kritikalitätseinstufung, alles als MCP-Werkzeuge.

**Was es nicht ist:** kein Mailclient und keine eigene Mail-Logik. Es reicht die vorhandene
MailFlow-API durch.

| Element | Wert |
|---|---|
| Remote | `https://github.com/trust11/mailflow-mcp.git` |
| Lokaler Pfad | `C:\Users\mike\source\repos\mailflow-mcp` |
| Branch / HEAD | `master` / `9fd8c72` — **gleichauf mit origin** |
| Version | 0.1.0 |
| Technik | TypeScript, Anbindung über stdio |
| Lizenz | MIT |
| Tests / CI | Testbefehl vorhanden (`vitest`), **keine CI** |
| Zustand | seit Juli 2026 unverändert |

**Es gehört zum MailFlow-Ökosystem** — Schwester-Repos sind `mailflow` (der eigene Fork des
Webmail-Clients) und `mail-auth-verifier`.

---

## 2. Abgeschlossene Arbeiten

Das Repo hat genau zwei Commits — es wurde an zwei Tagen im Juli gebaut und seither nicht mehr
angefasst:

| Wann | Was |
|---|---|
| 2026-07-06 | **Vollständige API-Abdeckung**: Mail, Suche, Senden, Entwürfe, Kategorien, Kritikalität, Regeln, Kontakte. Dazu ein Zeitlimit für Anfragen und die Lint-Konfiguration. |
| 2026-07-06 | Grundgerüst mit dem ersten funktionierenden Werkzeug `accounts.list_accounts`. |

---

## 3. Relevante Dateien und was sie tun

```
src/index.ts           Einstiegspunkt: meldet die Werkzeuge an, bedient stdio
src/mailflowClient.ts  Der HTTP-Zugriff auf die MailFlow-API, inklusive Zeitlimit
src/tools/             Je Bereich ein Werkzeug-Satz
src/types.ts           Typdefinitionen
docs/design.md         Architektur und Umfang — warum welche Werkzeuge, wo die Grenze liegt
.env.example           Vorlage: MAILFLOW_URL, MAILFLOW_USERNAME, MAILFLOW_PASSWORD
```

---

## 4. Architekturentscheide mit Begründung

**Eigenes Repo statt Teil von `mailflow`.** Der Webmail-Client ist ein Fork eines fremden
Projekts, in das Änderungen wieder eingebracht werden sollen. Ein MCP-Server darin hätte diesen
Weg verstopft — er ist eine eigene Sache mit eigenem Lebenszyklus und eigener Lizenz.

**MIT statt AGPL.** Anders als das geforkte MailFlow steht dieser Server unter MIT. Er ist
eigener Code und soll ohne die Auflagen der AGPL nutzbar sein.

**Dünne Schicht, keine eigene Logik.** Der Server reicht die API durch und erfindet nichts
dazu — keine eigene Einstufung, keine eigene Regelauswertung. Die Logik lebt in MailFlow; eine
Kopie hier würde bei jeder Änderung dort auseinanderlaufen.

**Ein Zeitlimit für jede Anfrage** (2026-07-06 nachgezogen). Ein MCP-Werkzeug ohne Zeitlimit
kann eine ganze Sitzung blockieren, wenn der Mailserver nicht antwortet — der Aufrufer sieht
nur, dass nichts passiert.

**Zugangsdaten kommen aus `.env`**, nie aus dem Quelltext. Die Vorlage `.env.example` nennt die
Namen, nicht die Werte.

---

## 5. Bauen und Testen

```bash
npm install
cp .env.example .env      # MAILFLOW_URL / MAILFLOW_USERNAME / MAILFLOW_PASSWORD eintragen
npm run build             # tsc
npm run dev               # tsx src/index.ts
npm test                  # vitest
npm run lint              # eslint, --max-warnings 0
```

Der MCP-Client (Claude Desktop, Claude Code) wird über stdio auf `dist/index.js` gerichtet.

**In dieser Session wurde weder gebaut noch getestet** — die Befehle stammen aus
`package.json`, nicht aus einem Lauf.

---

## 6. Offene Punkte, Fehler und nächste Schritte

**1 — Unklar, ob es überhaupt Tests gibt.** `npm test` ruft `vitest` auf, aber ob Testdateien
vorhanden sind, wurde nicht geprüft. Bei einem Server, der Mail **senden** kann, ist das eine
Lücke, die man kennen sollte, bevor man etwas ändert.

**2 — Keine CI.** Nichts prüft einen Push nach.

**3 — Version 0.1.0, seit Juli unverändert.** Zwei Commits, dann Stille. Bevor hier etwas
weitergebaut wird: klären, ob der Server tatsächlich in Gebrauch ist — er hängt an `mailflow`,
und dieses Vorhaben ist seinerseits pausiert.

**4 — `.claude/` ist unversioniert.** Entscheiden, ob es ins Repo gehört oder in `.gitignore`.

**5 — Keine Issue-Liste.**

**Kein bekannter Fehler.**

---

## 7. Fallstricke für die nächste Session

- **Der Server kann Mail senden.** Werkzeuge, die etwas nach aussen schicken, sind kein
  Spielfeld für schnelle Änderungen — ein Fehler landet bei echten Empfängern.
- **Keine Logik hier nachbauen.** Was MailFlow entscheidet, entscheidet MailFlow.
- **Keine Zugangsdaten in den Quelltext**, auch nicht als Rückfallwert.
- **Das Ökosystem hängt zusammen:** Ändert sich die MailFlow-API, bricht dieser Server —
  und der eigene MailFlow-Fork ist gerade pausiert.
