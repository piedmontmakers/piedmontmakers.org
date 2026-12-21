# fll-gear-api

Server side of the LEGO League Challenge gear form at `/fll-gear`
(`src/pages/fll-gear.astro`). GitHub Pages can't run server code, so the
page calls this Cloudflare Worker, which holds the only Airtable token.

```
coach email link ──► piedmontmakers.org/fll-gear?t=<token>
                          │  GET /team?t=…      (prefill: this team only)
                          │  POST /submit       (validated by branch)
                          ▼
                     fll-gear-api Worker ──► Airtable FLL-C 2026-27
                                              ├─ Team Logistics   (read)
                                              ├─ Host Info & Table Delivery (read)
                                              └─ Gear Plan 2026-27 (read/write, update only)
```

Validation is shared with the page through `src/lib/fll-gear.ts`; wrangler
bundles it from there, so the browser and server can't disagree.

## Configuration

| Name | Kind | Value |
|---|---|---|
| `AIRTABLE_TOKEN` | secret | Airtable PAT, scopes `data.records:read` + `data.records:write`, access to the FLL-C 2026-27 base only. Store it in 1Password; `wrangler secret put AIRTABLE_TOKEN`. |
| `AIRTABLE_BASE` | var | FLL-C 2026-27 base ID |
| `TEAMS_TABLE` | var | Team Logistics table ID |
| `HOSTS_TABLE` | var | Host Info & Table Delivery table ID (source of "has a table" and the pickup address) |
| `GEAR_TABLE` | var | Gear Plan 2026-27 table ID (created per the gear form plan) |
| `ALLOWED_ORIGINS` | var | In `wrangler.toml` |
| `FORM_MODE` | var | `open`, or `readonly` after the Jan 15 close-out |

Airtable PATs can't be limited per table, so the "read-only on Team
Logistics" rule is enforced in code: the Worker only ever PATCHes a Gear Plan
row it found by token.

## Deploy

```bash
cd workers/fll-gear-api
npx wrangler deploy
```

Then build the site with `PUBLIC_FLL_GEAR_API=https://fll-gear-api.<account>.workers.dev`
(the deploy workflow needs that env var added).

## Local preview without Airtable

`npm run dev` at the repo root with `PUBLIC_FLL_GEAR_API` unset runs the page
against an in-browser mock (`src/lib/fll-gear-mock.ts`):

- `http://localhost:4321/fll-gear?t=demo`: address on file
- `?t=demo-noaddr`: no address on file
- `?t=demo-readonly`: after close-out
- any other token: the "we don't recognize that link" error
