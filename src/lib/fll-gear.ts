// Shared contract for the LEGO League Challenge gear form (/fll-gear).
// Imported by the page script and the dev mock. The volunteers app keeps a copy
// (src/server/gear-plan/contract.ts) for the API: keep the two in step, so
// the browser and the server validate with the same rules. Keep it free of
// Astro and DOM imports.

export type Plan = "keep" | "pickup";
export type PickupMode = "home" | "leftOut";

/** A missing or broken part, reported by name ("Distance sensor"), not element number. */
export interface MissingPart {
  part: string;
  qty: number;
  notes: string;
}

export interface GearAnswer {
  responderName: string;
  responderEmail: string;
  responderPhone: string;
  /** Not asked: copied from the team's record (OnFile) when the answer is saved. */
  hasTable: boolean;
  kitCount: number;
  plan: Plan | "";
  // Keep branch
  inventoryCommitment: boolean;
  missingParts: MissingPart[];
  // Pickup branch
  useAddressOnFile: boolean;
  street: string;
  city: string;
  zip: string;
  /** Who to reach at a different pickup address (required when the address changes). */
  contactFirst: string;
  contactLast: string;
  contactPhone: string;
  contactEmail: string;
  pickupMode: PickupMode | "";
  windows: string[];
  leftOutConfirmed: boolean;
  leftOutLocation: string;
  accessNotes: string;
  kitPhotoAck: boolean;
}

export interface OnFile {
  hostAddress: string;
  /** The table host's name as recorded ("First Last"); shown beside the address. */
  hostName: string;
  totalKits: number;
  /** Has a practice table at home (false for Table collected teams). */
  hasTable: boolean;
  /**
   * The league already collected this team's table (Dec 2, for the
   * tournament) and is keeping it. The form then covers SPIKE kits only, and
   * "not coaching again" means bringing the kits to the 10th Street check-in
   * day instead of a home pickup.
   */
  tableCollected: boolean;
}

/** GET /team?t=<token> response. Only this team's fields; no coach emails. */
export interface TeamPrefill {
  /** "open" accepts answers; "readonly" shows the saved answer only (after 1/15). */
  mode: "open" | "readonly";
  team: { number: string; name: string; coaches: string[] };
  onFile: OnFile;
  answer: GearAnswer | null;
  lastSubmitted: string | null;
}

export type SubmitResult =
  | { ok: true; answer: GearAnswer; lastSubmitted: string }
  | { ok: false; error: "invalid"; fields: Record<string, string> }
  | { ok: false; error: "not_found" | "readonly" | "server" };

export const WINDOW_VALUES = ["Sat 8-12", "Sat 1-5", "Sun 8-12", "Sun 1-5"];

export function emptyAnswer(onFile?: OnFile): GearAnswer {
  return {
    responderName: "",
    responderEmail: "",
    responderPhone: "",
    hasTable: onFile?.hasTable ?? false,
    kitCount: onFile?.totalKits ?? 0,
    plan: "",
    inventoryCommitment: false,
    missingParts: [],
    useAddressOnFile: Boolean(onFile?.hostAddress),
    street: "",
    city: "",
    zip: "",
    contactFirst: "",
    contactLast: "",
    contactPhone: "",
    contactEmail: "",
    pickupMode: "",
    windows: [],
    leftOutConfirmed: false,
    leftOutLocation: "",
    accessNotes: "",
    kitPhotoAck: false,
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ZIP = /^\d{5}(-\d{4})?$/;

/** Ten digits once punctuation is stripped (a leading 1 is allowed). */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : null;
}

const clip = (s: unknown, max: number) => (typeof s === "string" ? s.trim().slice(0, max) : "");

/**
 * Coerce untrusted input into a GearAnswer and drop the other branch's
 * fields, so a resubmission that switches branches overwrites cleanly. Table
 * and kit count always come from the team's record, never from the browser.
 * For a team whose table was already collected, "pickup" keeps only the kit
 * check.
 */
export function cleanAnswer(input: Record<string, unknown>, onFile: OnFile): GearAnswer {
  const a = input as Partial<GearAnswer>;
  const plan: GearAnswer["plan"] = a.plan === "keep" || a.plan === "pickup" ? a.plan : "";
  const out: GearAnswer = {
    ...emptyAnswer(onFile),
    responderName: clip(a.responderName, 120),
    responderEmail: clip(a.responderEmail, 200).toLowerCase(),
    responderPhone: clip(a.responderPhone, 30),
    plan,
  };
  out.useAddressOnFile = false;
  if (plan === "keep") {
    out.inventoryCommitment = a.inventoryCommitment === true;
    out.missingParts = (Array.isArray(a.missingParts) ? a.missingParts : [])
      .slice(0, 50)
      .map((p) => ({
        part: clip(p?.part, 60),
        qty: Number.isInteger(p?.qty) ? Math.max(1, Math.min(999, p.qty)) : 1,
        notes: clip(p?.notes, 200),
      }))
      .filter((p) => p.part || p.notes);
  }
  if (plan === "pickup") out.kitPhotoAck = a.kitPhotoAck === true;
  if (plan === "pickup" && !onFile.tableCollected) {
    out.useAddressOnFile = a.useAddressOnFile === true;
    if (!out.useAddressOnFile) {
      out.street = clip(a.street, 200);
      out.city = clip(a.city, 80);
      out.zip = clip(a.zip, 10);
      out.contactFirst = clip(a.contactFirst, 60);
      out.contactLast = clip(a.contactLast, 60);
      out.contactPhone = clip(a.contactPhone, 30);
      out.contactEmail = clip(a.contactEmail, 200).toLowerCase();
    }
    out.pickupMode = a.pickupMode === "home" || a.pickupMode === "leftOut" ? a.pickupMode : "";
    if (out.pickupMode === "home") {
      out.windows = (Array.isArray(a.windows) ? a.windows : []).filter((w): w is string => WINDOW_VALUES.includes(w as string));
    }
    if (out.pickupMode === "leftOut") {
      out.leftOutConfirmed = a.leftOutConfirmed === true;
      out.leftOutLocation = clip(a.leftOutLocation, 500);
    }
    out.accessNotes = clip(a.accessNotes, 1000);
  }
  return out;
}

/**
 * Field-keyed error messages; empty when the answer can be saved. Keys match
 * the form's field names so the page can show each message inline.
 */
export function validateAnswer(a: GearAnswer, onFile: Pick<OnFile, "hostAddress" | "tableCollected">): Record<string, string> {
  const e: Record<string, string> = {};
  if (!a.responderName) e.responderName = "Add your name.";
  if (!EMAIL.test(a.responderEmail)) e.responderEmail = "Add an email we can reach you at.";
  if (!normalizePhone(a.responderPhone)) e.responderPhone = "Add a 10-digit phone number.";
  if (!a.plan) e.plan = "Choose whether you're coaching again.";

  if (a.plan === "keep" && !a.inventoryCommitment) {
    e.inventoryCommitment = "Check the box to confirm you'll inventory your kits.";
  }
  if (a.plan === "pickup" && !a.kitPhotoAck) {
    e.kitPhotoAck = onFile.tableCollected
      ? "Check the box to confirm you'll bring your kits to the check-in day."
      : "Check the box to confirm you'll check your kits before pickup.";
  }

  if (a.plan === "pickup" && !onFile.tableCollected) {
    if (a.useAddressOnFile && !onFile.hostAddress) e.useAddressOnFile = "We don't have an address on file. Enter one below.";
    if (!a.useAddressOnFile) {
      if (!a.street) e.street = "Add the street address.";
      if (!a.city) e.city = "Add the city.";
      if (!ZIP.test(a.zip)) e.zip = "Add a 5-digit zip code.";
      if (!a.contactFirst) e.contactFirst = "Add the contact's first name.";
      if (!a.contactLast) e.contactLast = "Add the contact's last name.";
      if (!normalizePhone(a.contactPhone)) e.contactPhone = "Add the contact's 10-digit phone number.";
      if (!EMAIL.test(a.contactEmail)) e.contactEmail = "Add the contact's email.";
    }
    if (!a.pickupMode) e.pickupMode = "Choose how we should pick up.";
    if (a.pickupMode === "home" && a.windows.length === 0) e.windows = "Check at least one window.";
    if (a.pickupMode === "leftOut") {
      if (!a.leftOutConfirmed) e.leftOutConfirmed = "Check the box to confirm the gear will be out by 8 AM.";
      if (!a.leftOutLocation) e.leftOutLocation = "Tell us where we'll find it.";
    }
  }
  return e;
}

/** The address the driver goes to, as one line. */
export function pickupAddress(a: GearAnswer, onFileAddress: string): string {
  return a.useAddressOnFile ? onFileAddress : `${a.street}, ${a.city}, CA ${a.zip}`;
}

// Missing parts are stored in one Airtable long-text field, one line per part,
// so Pat can read them without a linked table. These two keep the round trip.
export function formatMissingParts(parts: MissingPart[]): string {
  return parts.map((p) => `${p.part || "?"} × ${p.qty}${p.notes ? ` — ${p.notes}` : ""}`).join("\n");
}

export function parseMissingParts(text: string): MissingPart[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = /^(.+?) × (\d+)(?: — (.*))?$/.exec(line);
      return m ? { part: m[1] === "?" ? "" : m[1], qty: Number(m[2]), notes: m[3] ?? "" } : { part: "", qty: 1, notes: line };
    });
}
