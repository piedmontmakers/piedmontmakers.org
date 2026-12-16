// Teacher-grant awards by school year, shown on /teacher-grants. Routine
// edits live here: add a new year object when a round closes, following the
// shape of the most recent year, and add it to `allYears`. Totals are
// computed so they can't drift. The page layout is in
// src/pages/teacher-grants.astro.
//
// Donor-amount policy note: these are amounts the org GAVE OUT, which we
// publish for accountability. Never add per-donor dollar amounts here.

import { parseAmount, formatAmountKPlus, formatCountPlus } from "./stats";

// 2026-27 is the first year the program reached beyond Piedmont Unified:
// a PUSD application round ($30,365, 26 educators, 6 schools) plus
// DonorsChoose projects at Oakland schools ($6,101, 9 projects, 8 schools).
// Awards are grouped by subject rather than by district, on purpose: the
// story is the teachers' projects, not which district got what. Totals
// include transaction and platform fees, so they run a little above the sum
// of the line items; that's expected and not called out on the page.
export const grants_2026_27 = {
  total: "$36,466",
  schools: 14,
  projects: 34,
  applications: { submitted: 39, requested: "$65,000" },
  awards: [
    {
      area: "Engineering, building, and maker spaces",
      items: [
        { project: "Recess maker space materials for the school libraries", school: "Beach, Havens & Wildwood", amount: "$1,500" },
        { project: "Wind turbine design-testing equipment", school: "Wildwood Elementary", amount: "$1,300" },
        { project: "Earthquake shake table", school: "Wildwood Elementary", amount: "$200" },
        { project: "Hands-on building materials", school: "Achieve Academy", amount: "$204" },
        { project: "Parts for Hummingbird robotics kits", school: "Piedmont Middle School", amount: "$1,505" },
        { project: "Sewing machines and carpentry tools for the Life Lab", school: "Piedmont Middle School", amount: "$5,000" },
        { project: "Woodshop project supplies", school: "Montera Middle School", amount: "$389" },
        { project: "Belt/disc sander and jigsaw for the Engineering Lab", school: "Piedmont & Millennium High", amount: "$3,000" },
        { project: "Stocking the school makerspace", school: "Oakland High School", amount: "$946" },
      ],
    },
    {
      area: "Science and nature",
      items: [
        { project: "Earth-Sun model", school: "Beach Elementary", amount: "$100" },
        { project: "Microscope and acrylic trays for studying nature", school: "Wildwood Elementary", amount: "$150" },
        { project: "Joining the Cornell Lab's Project FeederWatch", school: "Wildwood Elementary", amount: "$1,100" },
        { project: "Building a greenhouse in the classroom", school: "Frick United Academy of Language", amount: "$450" },
        { project: "Lab equipment to outfit a science classroom", school: "Oakland School for the Arts", amount: "$480" },
        { project: "Honors and AP Physics C lab materials", school: "Piedmont & Millennium High", amount: "$2,850" },
        { project: "Biology lab equipment", school: "Piedmont & Millennium High", amount: "$1,200" },
      ],
    },
    {
      area: "Art, film, and design",
      items: [
        { project: "Felt plushies with LEDs", school: "Beach Elementary", amount: "$300" },
        { project: "Art supplies", school: "Markham Elementary", amount: "$260" },
        { project: "Printmaking supplies for young artists", school: "Lockwood STEAM Academy", amount: "$1,140" },
        { project: "Camcorders, document cameras, webcams, and stands for film and animation", school: "Piedmont Middle School", amount: "$7,000" },
        { project: "Yarn, crochet hooks, and knitting needles for the Fiber Arts Club", school: "Piedmont Middle School", amount: "$200" },
        { project: "Shelves for the ceramics kiln", school: "Piedmont & Millennium High", amount: "$1,150" },
        { project: "Figure sculpture materials inspired by Alberto Giacometti", school: "Piedmont & Millennium High", amount: "$200" },
        { project: "DSLR cameras for photography classes", school: "Ralph Bunche High School", amount: "$1,308" },
      ],
    },
    {
      area: "Early learning",
      items: [
        { project: "Classroom materials for TK", school: "Beach Elementary", amount: "$400" },
        { project: "Classroom materials for TK", school: "Wildwood Elementary", amount: "$280" },
        { project: "Magnetic building tiles and classroom materials for kindergarten", school: "Havens Elementary", amount: "$570" },
        { project: "Caterpillar enclosure for preschool", school: "Havens Elementary", amount: "$60" },
        { project: "Magnetic ten frames for early math", school: "Achieve Academy", amount: "$413" },
      ],
    },
    {
      area: "World languages and culture",
      items: [
        { project: "Roman aqueduct building challenge for Latin", school: "Beach, Havens & Wildwood", amount: "$500" },
        { project: "Traditional Mexican God's Eye crafts for Spanish", school: "Piedmont Middle School", amount: "$200" },
        { project: "Interactive learning materials for Spanish", school: "Piedmont Middle School", amount: "$200" },
      ],
    },
  ],
};

export const grants_2025_26 = {
  total: "$25,694",
  schools: 6,
  projects: 20,
  applications: { submitted: 27, requested: "$62,000" },
  awards: [
    { school: "Beach Elementary", project: "4th Grade LED circuit project", amount: "$175" },
    { school: "Beach Elementary", project: "TK manipulatives", amount: "$904" },
    { school: "Havens Elementary", project: "Library maker space materials", amount: "$500" },
    { school: "Havens Elementary", project: "TK items", amount: "$525" },
    { school: "Havens Elementary", project: "Foam blocks", amount: "$1,000" },
    { school: "Havens Elementary", project: "5th grade math materials", amount: "$300" },
    { school: "Havens Elementary", project: "Sensory tools", amount: "$300" },
    { school: "Wildwood Elementary", project: "Library maker space", amount: "$500" },
    { school: "Piedmont Middle School", project: "Spanish piñata supplies", amount: "$300" },
    { school: "Piedmont Middle School", project: "Retablo supplies", amount: "$300" },
    { school: "Piedmont Middle School", project: "Rubik's cubes", amount: "$250" },
    { school: "Piedmont Middle School", project: "Math licenses", amount: "$2,784" },
    { school: "Millennium High School", project: "Room organization materials", amount: "$800" },
    { school: "Piedmont High School", project: "Ceramics kiln funding", amount: "$2,464" },
    { school: "Piedmont High School", project: "Anatomy kits", amount: "$6,192" },
    { school: "Piedmont High School", project: "Biology exoneration lab", amount: "$1,050" },
    { school: "Piedmont High School", project: "Food safety lab", amount: "$300" },
    { school: "Piedmont High School", project: "Chemistry labs", amount: "$350" },
    { school: "Piedmont High School", project: "Glassware", amount: "$1,200" },
    { school: "Piedmont High School", project: "Physics equipment", amount: "$5,000" },
  ],
};

export const grants_2024_25 = {
  total: "$31,472",
  schools: 6,
  projects: 24,
  applications: { submitted: 32, requested: "$60,000" },
  awards: [
    {
      group: "Tri-School (Beach, Havens, Wildwood)",
      subtotal: "$3,950",
      projects: [
        "Beach TK: manipulatives, activities, experiences",
        "Beach 4th grade: sewn LED circuit project",
        "Havens kindergarten: science books + math tiles",
        "Havens: Variquest die-cut machine needles",
        "Wildwood 4th grade: art supplies",
        "Library Maker/STEAM books (3 campuses)",
      ],
    },
    {
      group: "Piedmont Middle School",
      subtotal: "$6,980",
      projects: [
        "Science: solar-powered car kits",
        "Fab Lab: computer + monitor",
        "Fab Lab: projector",
        "Music: flex-arrangement chamber music",
        "Spanish: piñata-making supplies",
        "Slime Club + Fish Keeping Club materials",
      ],
    },
    {
      group: "Piedmont & Millennium High School",
      subtotal: "$20,542",
      projects: [
        "Health Science: cardiac dissection tissue",
        "Biology: gel electrophoresis boxes + micropipettes",
        "Guitar Engineering: speaker project parts",
        "Chemistry: ECG and blood pressure sensors",
        "AP Physics C: professional development",
        "Math: graphing calculators + tools",
        "Ceramics: special glazes for Japanese tea ceremony",
        "Computer Science: Raspberry Pi parts + Arduino PD",
      ],
    },
  ],
};

export const grants_2023_24 = {
  total: "$24,677",
  totalGrants: "$20,977",
  storageNote: "+ $3,700 for engineering lab storage infrastructure",
  schools: 5,
  projects: 19,
  awards: [
    {
      group: "Tri-School (Havens, Beach, Wildwood)",
      subtotal: "$3,196",
      projects: [
        "STEAM library books",
        "Playground blocks",
        "Engineering toys",
        "Resin keychain materials",
        "LED plushie materials",
      ],
    },
    {
      group: "Piedmont Middle School",
      subtotal: "$8,855",
      projects: ["Laser cutter", "Solar car kits", "Repair tools", "Piñata materials"],
    },
    {
      group: "Piedmont & Millennium High School",
      subtotal: "$8,926",
      projects: [
        "Gel electrophoresis machines",
        "Bluetooth speaker materials",
        "Robotics supplies",
        "3D printer filament",
        "Arduino components",
        "Tutoring",
        "Library books",
        "Art supplies",
      ],
    },
  ],
};

// Roll-ups for the totals strip, computed from the year data above so they
// can't drift when a new round is added.
export const allYears = [grants_2026_27, grants_2025_26, grants_2024_25, grants_2023_24];
export const totalAwarded = formatAmountKPlus(
  allYears.reduce((sum, y) => sum + parseAmount(y.total), 0)
);
export const totalProjects = formatCountPlus(allYears.reduce((sum, y) => sum + y.projects, 0));
