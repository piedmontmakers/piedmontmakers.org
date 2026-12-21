// Dev-only stand-in for the gear plan API, so /fll-gear can be previewed
// with `npm run dev` and no Airtable access. The page imports this only when
// import.meta.env.DEV is true and PUBLIC_FLL_GEAR_API is unset, so it never
// ships in a production build. Saved answers live in localStorage.
//
// Tokens: ?t=demo (address on file), ?t=demo-noaddr (no address or table on file),
// ?t=demo-collected (table already collected for the tournament: kits only),
// ?t=demo-readonly (after the 1/15 close-out). Anything else is "not found".
// All team data here is made up.

import { cleanAnswer, validateAnswer, type GearAnswer, type SubmitResult, type TeamPrefill } from "./fll-gear";

const TEAMS: Record<string, Omit<TeamPrefill, "answer" | "lastSubmitted">> = {
  demo: {
    mode: "open",
    team: { number: "00000", name: "Demo Bricks", coaches: ["Sample Coach", "Second Coach"] },
    onFile: { hostAddress: "100 Example Ave, Piedmont, CA 94611", hostName: "Sample Host", totalKits: 2, hasTable: true, tableCollected: false },
  },
  "demo-noaddr": {
    mode: "open",
    team: { number: "00001", name: "Demo No Address", coaches: ["Sample Coach"] },
    onFile: { hostAddress: "", hostName: "", totalKits: 1, hasTable: false, tableCollected: false },
  },
  "demo-readonly": {
    mode: "readonly",
    team: { number: "00002", name: "Demo Closed", coaches: ["Sample Coach"] },
    onFile: { hostAddress: "100 Example Ave, Piedmont, CA 94611", hostName: "Sample Host", totalKits: 2, hasTable: true, tableCollected: false },
  },
  "demo-collected": {
    mode: "open",
    team: { number: "00003", name: "Demo Table Collected", coaches: ["Sample Coach"] },
    onFile: { hostAddress: "100 Example Ave, Piedmont, CA 94611", hostName: "Sample Host", totalKits: 2, hasTable: false, tableCollected: true },
  },
};

const key = (t: string) => `fll-gear-mock:${t}`;
const wait = () => new Promise((r) => setTimeout(r, 350));

function saved(t: string): { answer: GearAnswer; lastSubmitted: string } | null {
  try {
    return JSON.parse(localStorage.getItem(key(t)) ?? "null");
  } catch {
    return null;
  }
}

export async function mockGetTeam(t: string): Promise<TeamPrefill | null> {
  await wait();
  const team = TEAMS[t];
  if (!team) return null;
  const s = saved(t);
  return { ...team, answer: s?.answer ?? null, lastSubmitted: s?.lastSubmitted ?? null };
}

export async function mockSubmit(t: string, body: Record<string, unknown>): Promise<SubmitResult> {
  await wait();
  const team = TEAMS[t];
  if (!team) return { ok: false, error: "not_found" };
  if (team.mode === "readonly") return { ok: false, error: "readonly" };
  const answer = cleanAnswer(body, team.onFile);
  const fields = validateAnswer(answer, team.onFile);
  if (Object.keys(fields).length) return { ok: false, error: "invalid", fields };
  const lastSubmitted = new Date().toISOString();
  localStorage.setItem(key(t), JSON.stringify({ answer, lastSubmitted }));
  return { ok: true, answer, lastSubmitted };
}
