// fll-gear-api: the server side of /fll-gear on piedmontmakers.org.
//
//   GET  /team?t=<token>   → TeamPrefill for that one team (404 if unknown)
//   POST /submit {t, answer} → validates by branch, updates the team's row
//
// Holds the only Airtable token. It reads Team Logistics and Host Info & Table
// Delivery, and reads/writes the
// pre-created Gear Plan 2026-27 rows; it never creates rows and never writes
// Team Logistics. Validation rules are shared with the page through
// src/lib/fll-gear.ts. Setup and deploy: ../README.md.

import {
  cleanAnswer,
  emptyAnswer,
  formatMissingParts,
  parseMissingParts,
  pickupAddress,
  normalizePhone,
  validateAnswer,
  type GearAnswer,
  type OnFile,
  type TeamPrefill,
} from "../../../src/lib/fll-gear";

interface Env {
  /** Secret. Personal access token scoped to this base: data.records:read on Team Logistics, read/write on Gear Plan. */
  AIRTABLE_TOKEN: string;
  /** Vars (wrangler.toml or dashboard). */
  AIRTABLE_BASE: string;
  GEAR_TABLE: string;
  TEAMS_TABLE: string;
  /** Host Info & Table Delivery: where each team's practice table is. */
  HOSTS_TABLE: string;
  /** Comma-separated origins allowed to call the API. */
  ALLOWED_ORIGINS: string;
  /** "open" (default) or "readonly" after the 1/15 close-out. */
  FORM_MODE?: string;
}

type Fields = Record<string, unknown>;
interface AirtableRecord {
  id: string;
  fields: Fields;
}

// Airtable option names. Keep in step with src/data/fll-gear.ts.
const PLAN = { keep: "Keep both", pickup: "Pickup both", keepKits: "Keep kits", kitsToCheckIn: "Kits to check-in" } as const;
const MODE = { home: "Someone home", leftOut: "Left out by Sat 8 AM" } as const;

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get("Origin") ?? "";
    const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
    const cors: Record<string, string> = allowed.includes(origin)
      ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" }
      : {};
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors } });

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);

    try {
      if (req.method === "GET" && url.pathname === "/team") {
        const found = await findTeam(env, url.searchParams.get("t") ?? "");
        if (!found) return json({ ok: false, error: "not_found" }, 404);
        return json(toPrefill(env, found));
      }

      if (req.method === "POST" && url.pathname === "/submit") {
        const body = (await req.json().catch(() => null)) as { t?: string; answer?: Fields } | null;
        const found = body ? await findTeam(env, body.t ?? "") : null;
        if (!found || !body?.answer) return json({ ok: false, error: "not_found" }, 404);
        if (formMode(env) === "readonly") return json({ ok: false, error: "readonly" }, 403);

        const onFile = onFileOf(found);
        const answer = cleanAnswer(body.answer, onFile);
        const fields = validateAnswer(answer, onFile);
        if (Object.keys(fields).length) return json({ ok: false, error: "invalid", fields }, 400);

        const lastSubmitted = new Date().toISOString();
        await airtable(env, `${env.GEAR_TABLE}/${found.gear.id}`, {
          method: "PATCH",
          body: JSON.stringify({ fields: toGearFields(answer, onFile, lastSubmitted), typecast: true }),
        });
        return json({ ok: true, answer, lastSubmitted });
      }

      return json({ ok: false, error: "not_found" }, 404);
    } catch (err) {
      console.error(err);
      return json({ ok: false, error: "server" }, 502);
    }
  },
};

const formMode = (env: Env): TeamPrefill["mode"] => (env.FORM_MODE === "readonly" ? "readonly" : "open");

async function airtable(env: Env, path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(`https://api.airtable.com/v0/${env.AIRTABLE_BASE}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.AIRTABLE_TOKEN}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Airtable ${res.status}: ${await res.text()}`);
  return res.json();
}

interface Found {
  gear: AirtableRecord;
  team: AirtableRecord;
  /** The team's Host Info & Table Delivery record, if it has one. */
  host: AirtableRecord | null;
}

/** The team's Gear Plan row, its linked Team Logistics row, and its table host, or null. */
async function findTeam(env: Env, t: string): Promise<Found | null> {
  if (!TOKEN.test(t)) return null; // also keeps the formula below injection-free
  const q = new URLSearchParams({ filterByFormula: `{Token} = '${t}'`, maxRecords: "2" });
  const { records } = (await airtable(env, `${env.GEAR_TABLE}?${q}`)) as { records: AirtableRecord[] };
  if (records.length !== 1) return null;
  const teamId = (records[0].fields["Team"] as string[] | undefined)?.[0];
  if (!teamId) return null;
  const team = (await airtable(env, `${env.TEAMS_TABLE}/${teamId}`)) as AirtableRecord;
  return { gear: records[0], team, host: await findHost(env, text(team.fields["Team Number"])) };
}

/**
 * Host Info & Table Delivery is keyed by a typed Team Number, not a link, and a
 * team can appear twice (71312 did on 2026-12-20, with two addresses). The most
 * recently created record wins, on the reasoning that a later sign-up corrects
 * an earlier one.
 */
async function findHost(env: Env, teamNumber: string): Promise<AirtableRecord | null> {
  if (!/^\d{3,6}$/.test(teamNumber)) return null; // keeps the formula injection-free
  const q = new URLSearchParams({ filterByFormula: `TRIM({Team Number}) = '${teamNumber}'` });
  const { records } = (await airtable(env, `${env.HOSTS_TABLE}?${q}`)) as { records: (AirtableRecord & { createdTime: string })[] };
  return records.sort((a, b) => b.createdTime.localeCompare(a.createdTime))[0] ?? null;
}

/**
 * "Table collected" is set on the Gear Plan row when the rows are created, for
 * the 15 teams whose table the league picked up on Dec 2 for the tournament
 * (2026 FLL-C Community Tournament planning sheet, Tables tab). Their form
 * covers SPIKE kits only.
 */
const isTableCollected = (found: Found) => found.gear.fields["Table collected"] === true;

/**
 * Where the table and kits are. The table-delivery address comes first: it's
 * where the league dropped the table in August. Team Logistics' Host Address is
 * the fallback for teams with no delivery record.
 */
const hostAddressOf = (found: Found) =>
  text(found.host?.fields["Host Address"]) || text(found.team.fields["Host Address"]);

/**
 * What the form shows instead of asking: kit count (Team Logistics' Total Kits)
 * and whether the team has a table. Every Host Info & Table Delivery record
 * means a table (a drop time in August, or "none - I already have a table");
 * all 62 teams had one as of 2026-12-20.
 */
function onFileOf(found: Found): OnFile {
  const tableCollected = isTableCollected(found);
  return {
    hostAddress: hostAddressOf(found),
    totalKits: Number(text(found.team.fields["Total Kits"])) || 0,
    hasTable: !tableCollected && found.host !== null,
    tableCollected,
  };
}

/** Lookup and linked fields arrive as arrays; flatten to one string. */
function text(v: unknown): string {
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(", ");
  if (v && typeof v === "object" && "name" in v) return String((v as { name: unknown }).name);
  return v == null ? "" : String(v).trim();
}

function toPrefill(env: Env, found: Found): TeamPrefill {
  const { gear, team } = found;
  const f = team.fields;
  const coaches = ["Coach 1", "Coach 2", "Coach 3", "Coach 4"].map((k) => text(f[k])).filter(Boolean);
  const onFile = onFileOf(found);
  const prefill: TeamPrefill = {
    mode: formMode(env),
    team: { number: text(f["Team Number"]), name: text(f["Team Name"]), coaches },
    onFile,
    answer: null,
    lastSubmitted: text(gear.fields["Last submitted"]) || null,
  };
  if (gear.fields["Plan"]) prefill.answer = fromGearFields(gear.fields, prefill);
  return prefill;
}

function toGearFields(a: GearAnswer, onFile: OnFile, lastSubmitted: string): Fields {
  const { hostAddress, tableCollected } = onFile;
  const keep = a.plan === "keep";
  // A home pickup only for teams that still have their table.
  const pickup = a.plan === "pickup" && !tableCollected;
  const plan = tableCollected ? (keep ? PLAN.keepKits : PLAN.kitsToCheckIn) : keep ? PLAN.keep : PLAN.pickup;
  return {
    "Plan": plan,
    "Responder name": a.responderName,
    "Responder email": a.responderEmail,
    "Responder phone": normalizePhone(a.responderPhone),
    "Last submitted": lastSubmitted,
    // Not asked on the form: recorded from the team's records as of this answer.
    "Has table": onFile.hasTable,
    "Kit count": onFile.totalKits,
    // Keep branch (cleared on pickup, so a switched answer leaves nothing stale)
    "Inventory commitment": keep && a.inventoryCommitment,
    "Missing parts": keep ? formatMissingParts(a.missingParts) : "",
    // Pickup branch (cleared on keep)
    "Pickup address": pickup ? pickupAddress(a, hostAddress) : "",
    "Address changed": pickup && !a.useAddressOnFile,
    "Pickup mode": pickup ? MODE[a.pickupMode as "home" | "leftOut"] : null,
    "Pickup windows": pickup && a.pickupMode === "home" ? a.windows : [],
    "Left-out location": pickup && a.pickupMode === "leftOut" ? a.leftOutLocation : "",
    // The responder's phone doubles as the pickup-day contact for the route view.
    "Pickup cell": pickup ? normalizePhone(a.responderPhone) : "",
    "Access notes": pickup ? a.accessNotes : "",
    "Kit photo acknowledged": a.plan === "pickup" && a.kitPhotoAck,
  };
}

/** Rebuild the saved answer so the form reopens prefilled with it. */
function fromGearFields(g: Fields, prefill: TeamPrefill): GearAnswer {
  const a = emptyAnswer(prefill.onFile);
  a.responderName = text(g["Responder name"]);
  a.responderEmail = text(g["Responder email"]);
  a.responderPhone = text(g["Responder phone"]);
  const plan = text(g["Plan"]);
  a.plan = plan === PLAN.keep || plan === PLAN.keepKits ? "keep" : "pickup";
  if (a.plan === "pickup" && prefill.onFile.tableCollected) {
    a.kitPhotoAck = g["Kit photo acknowledged"] === true;
    return a;
  }
  if (a.plan === "keep") {
    a.inventoryCommitment = g["Inventory commitment"] === true;
    a.missingParts = parseMissingParts(text(g["Missing parts"]));
    return a;
  }
  a.useAddressOnFile = g["Address changed"] !== true;
  if (!a.useAddressOnFile) {
    const addr = text(g["Pickup address"]);
    const m = /^(.*), (.*), CA (\d{5}(?:-\d{4})?)$/.exec(addr);
    [a.street, a.city, a.zip] = m ? [m[1], m[2], m[3]] : [addr, "", ""];
  }
  const mode = text(g["Pickup mode"]);
  a.pickupMode = mode === MODE.home ? "home" : mode === MODE.leftOut ? "leftOut" : "";
  a.windows = Array.isArray(g["Pickup windows"]) ? (g["Pickup windows"] as string[]) : [];
  a.leftOutConfirmed = a.pickupMode === "leftOut"; // only saved once confirmed
  a.leftOutLocation = text(g["Left-out location"]);
  a.accessNotes = text(g["Access notes"]);
  a.kitPhotoAck = g["Kit photo acknowledged"] === true;
  return a;
}
