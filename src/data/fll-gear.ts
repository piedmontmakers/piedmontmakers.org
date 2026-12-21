// LEGO League Challenge 2026-27 gear plan: one response per team about the
// practice table and SPIKE kits for the off-season. Pages: /fll-gear (the
// per-team form, reached by a tokened link in the coach email) and
// /fll-gear/inventory (kit inventory instructions for teams that keep gear).
//
// Answers are written to the "Gear Plan 2026-27" table in the FLL-C 2026-27
// Airtable base by the gear plan API, which lives in the Makers Volunteers app
// on Vercel (piedmontmakers/volunteers: src/server/gear-plan/, notes in
// docs/gear-plan-api.md). The site itself never holds an Airtable token.
//
// Time-bound: retire both pages after the 10th Street check-in day (date set
// after the Jan 23-24, 2027 pickup weekend).

/**
 * Base URL of the gear plan API. `npm run dev` uses an in-browser mock
 * (src/lib/fll-gear-mock.ts) so the page can be previewed with ?t=demo; set
 * PUBLIC_FLL_GEAR_API to point a local run at a real API instead. Set it to
 * "" in a build to show "not open yet".
 */
export const FLL_GEAR_API: string =
  import.meta.env.PUBLIC_FLL_GEAR_API ?? (import.meta.env.DEV ? "" : "https://volunteers-phi.vercel.app/api/gear-plan");

export const DATES = {
  responseDue: "Thursday, December 31",
  responseDueShort: "Thursday 12/31",
  missingPartsDue: "January 15",
  pickupWeekend: "January 23-24",
  leftOutBy: "Saturday 1/23 at 8:00 AM",
  nextSeason: "2027-28",
  /** When the league collected 15 teams' tables for the Dec 5 tournament. */
  tableCollected: "December 2",
};

/**
 * FIRST's Nov 18, 2026 announcement of its next K-8 program (partners:
 * Qualcomm/Arduino, REV Robotics, Walt Disney Imagineering). Linked from the
 * form's "coaching again?" note, which reflects the board's Dec 15, 2026 plan
 * to stay with FIRST in 2027-28 ("Piedmont Makers Robotics: 2027+ League
 * Options" in the board Drive).
 */
export const FIRST_NEXT_SEASON_URL =
  "https://www.firstinspires.org/about/press-room/first-and-qualcomm-technologies-inc.-launch-next-generation-of-k-8-robotics-education";

/** Single-select option names in Gear Plan 2026-27. Keep in step with the volunteers app's src/server/gear-plan/service.ts. */
export const PLAN = {
  keep: "Keep both",
  pickup: "Pickup both",
  // Teams whose table the league already collected (Table collected = true):
  keepKits: "Keep kits",
  kitsToCheckIn: "Kits to check-in",
} as const;
export const PICKUP_MODE = { home: "Someone home", leftOut: "Left out by Sat 8 AM" } as const;

/** Pickup windows: `value` is the multiple-select option name in Airtable. */
export const PICKUP_WINDOWS = [
  { value: "Sat 8-12", label: "Sat 1/23, 8 AM-12 PM" },
  { value: "Sat 1-5", label: "Sat 1/23, 1-5 PM" },
  { value: "Sun 8-12", label: "Sun 1/24, 8 AM-12 PM" },
  { value: "Sun 1-5", label: "Sun 1/24, 1-5 PM" },
] as const;

/**
 * Reference photo of a complete SPIKE kit, everything in the bin (Pat, 2026-12-21). One 1152x864 file
 * serves both the inline image and the tap-to-open full size. Set to null to
 * show the "photo coming" placeholder instead.
 */
export const KIT_PHOTO: null | { src: string; full: string; alt: string } = {
  src: "/img/robotics/fll-gear/complete-kit-packed.jpg",
  full: "/img/robotics/fll-gear/complete-kit-packed.jpg",
  alt: "A complete SPIKE Prime kit packed in its yellow bin with the lid off: building parts underneath, and the yellow hub, motors, sensors and wheels on top.",
};

/**
 * Electronics and wheels to check in each SPIKE kit (Pat, 2026-12-20). These are
 * minimums: a kit may have more. A team should have at least twice this
 * (two kits), and in particular two hubs. Building parts are not counted.
 * Thumbnails are LEGO element photos from Brickset (element IDs in comments),
 * cropped to 96x96; the building-parts tray is cropped from the coach deck.
 */
const PART_IMG = "/img/robotics/fll-gear/parts";
export const KIT_CHECKLIST = [
  { part: "Yellow hub", perKit: 1, img: `${PART_IMG}/hub.jpg`, alt: "SPIKE Prime hub: a yellow and white brick-shaped computer" }, // 6464165
  { part: "Large motors", perKit: 2, img: `${PART_IMG}/large-motor.jpg`, alt: "SPIKE Prime large motor" }, // 6384811
  { part: "Medium motors", perKit: 2, img: `${PART_IMG}/medium-motor.jpg`, alt: "SPIKE Prime medium motor" }, // 6359210
  { part: "Optical sensors", perKit: 2, img: `${PART_IMG}/optical-sensor.jpg`, alt: "SPIKE Prime color (optical) sensor" }, // 6217705
  { part: "Force sensor", perKit: 1, img: `${PART_IMG}/force-sensor.jpg`, alt: "SPIKE Prime force sensor with its push button" }, // 6217712
  { part: "Distance sensor", perKit: 1, img: `${PART_IMG}/distance-sensor.jpg`, alt: "SPIKE Prime distance sensor with two round eyes" }, // 6302968
  { part: "Medium wheels", perKit: 4, img: `${PART_IMG}/medium-wheel.jpg`, alt: "56 mm wheel with a light blue tire" }, // 6253244
  { part: "Large wheels", perKit: 4, img: `${PART_IMG}/large-wheel.jpg`, alt: "88 mm wheel with a light blue tire" }, // 6261593
  { part: "Pivot wheels", perKit: "1-2", img: `${PART_IMG}/pivot-wheel.jpg`, alt: "Light blue beam with a round cup that holds the white ball of the pivot wheel" }, // 6261590
] as const;

export const BUILDING_PARTS_IMG = { img: `${PART_IMG}/building-parts.jpg`, alt: "A SPIKE kit tray full of building pieces" };

/** Photos from the August 2026 coach training deck. */
export const GEAR_PHOTOS = {
  spike: {
    src: "/img/robotics/fll-gear/spike-core-and-expansion.jpg",
    alt: "A LEGO SPIKE Prime core set in its yellow bin with sorting trays, hub, motors and sensors, beside the SPIKE Prime expansion set box and its loose parts.",
  },
  missionBox: {
    src: "/img/robotics/fll-gear/mission-model-box.jpg",
    alt: "The long, flat LEGO cardboard box the challenge set arrives in.",
  },
  gameTable: {
    src: "/img/robotics/fll-gear/game-table.jpg",
    alt: "A robot game table: a black-walled table with the printed challenge mat and built mission models standing on it.",
  },
};
