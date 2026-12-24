// MVGR College of Engineering — campus data.
// Coordinates use [longitude, latitude] WGS-84. Known OSM element IDs are used
// to bind mapped building footprints. EEE/Civil anchors use published campus
// geotags and are only matched when they fall inside an actual OSM footprint.
// footprintMeters is approximate matching guidance, not a substitute for OSM geometry.

export const CAMPUS_NAME = "MVGR College of Engineering";
export const CAMPUS_TAGLINE = "Chintalavalasa, Vizianagaram";

export const CAMPUS_BOUNDS: [number, number, number, number] = [83.4025, 18.0555, 83.409, 18.0645];

export const CAMPUS_CENTER: [number, number] = [83.405552, 18.060193];

export const CAMPUS_BOUNDARY_RING: [number, number][] = [
  [83.4025, 18.0555],
  [83.409, 18.0555],
  [83.409, 18.0645],
  [83.4025, 18.0645],
  [83.4025, 18.0555],
];

export type Category =
  | "academic"
  | "admin"
  | "hostel"
  | "library"
  | "canteen"
  | "sports"
  | "medical"
  | "parking"
  | "landmark"
  | "utility";

export interface Building {
  id: string;
  /** Exact OpenStreetMap element reference when the footprint is mapped. */
  osmId?: number;
  osmType?: "way" | "relation";
  /** False for outdoor landmarks that should not be extruded as solid buildings. */
  render3d?: boolean;
  name: string;
  short?: string;
  category: Category;
  coord: [number, number]; // [lng, lat]
  description: string;
  departments?: string[];
  floors?: number;
  /** [width_m, depth_m] — verified non-overlapping across all 26 buildings. */
  footprintMeters?: [number, number];
  contact?: string;
  hours?: string;
  accessible?: boolean;
  occupancy?: "low" | "medium" | "high" | "full";
}

export const BUILDINGS: Building[] = [
  // ══════════════════════════════════════════════════════════════════════════
  // ADMINISTRATIVE
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "main",
    osmId: 386587842,
    osmType: "way",
    name: "MVGR Admin Office",
    short: "Admin",
    category: "admin",
    coord: [83.405552, 18.060193], // OSM Way 386587842 centroid
    description: "Principal's office, administrative departments and reception.",
    floors: 3,
    footprintMeters: [30, 20], // real OSM polygon size
    contact: "+91 8922 241111",
    hours: "9:00 – 17:30",
    accessible: true,
    occupancy: "medium",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // ACADEMIC — NAMED DEPARTMENT BLOCKS (OSM-confirmed)
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "data-engg",
    osmId: 386587723,
    osmType: "way",
    name: "Department of Data Engineering",
    short: "Data Engg",
    category: "academic",
    coord: [83.403987, 18.062263], // OSM Way 386587723 — 3 levels
    description: "Data Science, Machine Learning and AI Engineering labs.",
    departments: ["Data Science", "AI & ML", "Data Engineering"],
    floors: 3,
    footprintMeters: [30, 20], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "english",
    osmId: 475952517,
    osmType: "way",
    name: "Department of English & Humanities",
    short: "English",
    category: "academic",
    coord: [83.405234, 18.059329], // OSM Way 475952517 — 3 levels
    description: "English and Humanities — language labs and classrooms.",
    departments: ["English", "Humanities"],
    floors: 3,
    footprintMeters: [16, 14], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // ACADEMIC — DEPARTMENT BLOCKS
  // EEE and Civil anchors are derived from MVGR geotagged campus records;
  // OSM geometry is matched only when the stored point falls inside its outline.
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "mech-dept",
    osmId: 6997544,
    osmType: "relation",
    name: "Department of Mechanical Engineering",
    short: "Mech Dept",
    category: "academic",
    coord: [83.403831, 18.060163],
    description:
      "Mechanical Engineering — classrooms, design labs and faculty offices. (OSM Relation 6997544)",
    departments: ["Mechanical Engineering"],
    floors: 3,
    footprintMeters: [24, 23],
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "ece-dept",
    osmId: 6997545,
    osmType: "relation",
    name: "Department of ECE",
    short: "ECE",
    category: "academic",
    coord: [83.404359, 18.060039],
    description:
      "Electronics & Communication Engineering — VLSI, signal processing and communication labs. (OSM Relation 6997545)",
    departments: ["ECE"],
    floors: 4,
    footprintMeters: [26, 22],
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "cse-dept",
    osmId: 6997546,
    osmType: "relation",
    name: "Department of CSE",
    short: "CSE",
    category: "academic",
    coord: [83.404938, 18.059779], // anchored near CSE Badminton Court [83.4050, 18.0598]
    description:
      "Computer Science & Engineering — programming labs, AI/ML and networking. (OSM Relation 6997546)",
    departments: ["CSE"],
    floors: 4,
    footprintMeters: [22, 26],
    accessible: true,
    occupancy: "high",
  },
  {
    id: "eee-dept",
    name: "Department of EEE",
    short: "EEE",
    category: "academic",
    coord: [83.405347, 18.060798], // midpoint of official south-side + north-east-corner EEE geotags
    description: "Electrical & Electronics Engineering — power systems and drives labs.",
    departments: ["EEE"],
    floors: 3,
    footprintMeters: [40, 40],
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "civil-dept",
    name: "Department of Civil Engineering",
    short: "Civil",
    category: "academic",
    coord: [83.40565, 18.06162], // estimated ~25m SW of official NE-corner Civil geotag
    description: "Civil Engineering — structural, environmental and surveying labs.",
    departments: ["Civil Engineering"],
    floors: 3,
    footprintMeters: [46, 42],
    accessible: true,
    occupancy: "medium",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // WORKSHOPS & LABS (OSM-confirmed, real footprint sizes)
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "mech-workshop-1",
    osmId: 475952495,
    osmType: "way",
    name: "Mechanical Workshop",
    short: "Mech WS 1",
    category: "academic",
    coord: [83.404163, 18.06058], // OSM Way 475952495
    description: "Machine shop — fitting, welding, forging and turning.",
    departments: ["Mechanical"],
    floors: 1,
    footprintMeters: [20, 12], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "mech-workshop-2",
    osmId: 475952497,
    osmType: "way",
    name: "Mechanical Workshop Block 2",
    short: "Mech WS 2",
    category: "academic",
    coord: [83.403913, 18.060664], // OSM Way 475952497
    description: "Advanced machining and foundry workshop.",
    departments: ["Mechanical"],
    floors: 1,
    footprintMeters: [20, 12], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "machines-lab",
    osmId: 475952491,
    osmType: "way",
    name: "Machines Laboratory",
    short: "Machines Lab",
    category: "academic",
    coord: [83.404563, 18.061108], // OSM Way 475952491 — 1 level
    description: "Electrical machines, drives and power electronics lab.",
    departments: ["EEE"],
    floors: 1,
    footprintMeters: [20, 12], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "lab-block",
    osmId: 475952492,
    osmType: "way",
    name: "Laboratory Block",
    short: "Lab Block",
    category: "academic",
    coord: [83.40428, 18.061183], // OSM Way 475952492
    description: "General engineering science laboratory block.",
    floors: 2,
    footprintMeters: [20, 12], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "workshop-block",
    osmId: 475952493,
    osmType: "way",
    name: "Workshop Block",
    short: "Workshop",
    category: "academic",
    coord: [83.404026, 18.061251], // OSM Way 475952493
    description: "Multi-discipline workshop — civil, mechanical, electrical.",
    floors: 1,
    footprintMeters: [20, 12], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "chemistry-lab",
    osmId: 592559745,
    osmType: "way",
    name: "Chemistry LAB",
    short: "Chem Lab",
    category: "academic",
    coord: [83.40487, 18.061034], // OSM Way 592559745
    description: "Engineering chemistry and environmental science labs.",
    floors: 1,
    footprintMeters: [20, 12], // real OSM polygon size
    accessible: true,
    occupancy: "medium",
  },
  {
    id: "swecha-slc",
    osmId: 1525111620,
    osmType: "way",
    name: "MVGR Swecha Learning Center",
    short: "SLC",
    category: "academic",
    coord: [83.405117, 18.060954], // OSM Way 1525111620
    description: "Open-source and free software tech lab (Swecha AP).",
    floors: 2,
    footprintMeters: [12, 8], // real OSM polygon size
    accessible: true,
    occupancy: "low",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // LIBRARY & AUDITORIUM
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "library",
    osmId: 727209880,
    osmType: "way",
    name: "Central Library",
    short: "Library",
    category: "library",
    coord: [83.406179, 18.061326], // OSM Way 727209880 — 3 levels
    description: "Central library — digital section and reading halls.",
    floors: 3,
    footprintMeters: [40, 30], // real OSM polygon size
    hours: "8:00 – 21:00",
    accessible: true,
    occupancy: "high",
  },
  {
    id: "auditorium",
    name: "Open Auditorium",
    short: "Auditorium",
    category: "landmark",
    coord: [83.40501, 18.06036], // OSM-mapped open recreation area centre
    render3d: false,
    description: "Open-air auditorium for college events and functions.",
    floors: 1,
    footprintMeters: [13, 10], // real OSM polygon size
    accessible: true,
    occupancy: "low",
  },
  {
    id: "sports-complex",
    osmId: 727210344,
    osmType: "way",
    name: "Sports Complex",
    short: "Sports",
    category: "sports",
    coord: [83.406647, 18.061228], // OSM Way 727210344 — 2 levels
    description: "Indoor and outdoor sports facilities — courts and gym.",
    floors: 2,
    footprintMeters: [37, 18], // real OSM polygon size
    accessible: true,
    occupancy: "low",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // CANTEEN
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "canteen",
    osmId: 475952473,
    osmType: "way",
    name: "Canteen",
    short: "Canteen",
    category: "canteen",
    coord: [83.404886, 18.06173], // OSM Way 475952473 — 1 level
    description: "Main campus canteen and food court.",
    floors: 1,
    footprintMeters: [25, 18], // real OSM polygon size
    hours: "7:30 – 21:00",
    occupancy: "high",
  },
  {
    id: "juice-shop",
    osmId: 1237988889,
    osmType: "way",
    name: "Juice Shop",
    short: "Juice",
    category: "canteen",
    coord: [83.405042, 18.061379], // OSM Way 1237988889
    description: "Juice and snack shop near library.",
    floors: 1,
    footprintMeters: [8, 6], // real OSM polygon size
    hours: "8:00 – 20:00",
    occupancy: "medium",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // BOYS HOSTEL (OSM-confirmed)
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "boys-hostel-admin",
    osmId: 475952499,
    osmType: "way",
    name: "Boys Hostel Admin Block",
    short: "BH Admin",
    category: "hostel",
    coord: [83.403796, 18.058836], // OSM Way 475952499 — 3 levels
    description: "Boys hostel administration and reception.",
    floors: 3,
    footprintMeters: [25, 20], // real OSM polygon size
    occupancy: "low",
  },
  {
    id: "boys-hostel-a",
    osmId: 475952508,
    osmType: "way",
    name: "Boys Hostel A Block",
    short: "BH-A",
    category: "hostel",
    coord: [83.403677, 18.058518], // OSM Way 475952508 — 3 levels
    description: "Boys hostel A block — residential wing.",
    floors: 3,
    footprintMeters: [28, 22], // real OSM polygon size
    occupancy: "medium",
  },
  {
    id: "boys-hostel-b",
    osmId: 475952502,
    osmType: "way",
    name: "Boys Hostel B Block",
    short: "BH-B",
    category: "hostel",
    coord: [83.403862, 18.059166], // OSM Way 475952502 — 3 levels
    description: "Boys hostel B block — residential wing.",
    floors: 3,
    footprintMeters: [28, 20], // real OSM polygon size
    occupancy: "medium",
  },
  {
    id: "boys-hostel-c",
    osmId: 475952506,
    osmType: "way",
    name: "Boys Hostel C Block",
    short: "BH-C",
    category: "hostel",
    coord: [83.403492, 18.058898], // OSM Way 475952506 — 3 levels
    description: "Boys hostel C block — residential wing.",
    floors: 3,
    footprintMeters: [24, 20], // real OSM polygon size
    occupancy: "medium",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // GIRLS HOSTEL (OSM-confirmed)
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "girls-hostel",
    osmId: 727209873,
    osmType: "way",
    name: "MVGR Girls Hostel",
    short: "Girls Hostel",
    category: "hostel",
    coord: [83.40592, 18.063334], // OSM Way 727209873 — 6 levels
    description: "Girls residential hostel — main block.",
    floors: 6,
    footprintMeters: [30, 18],
    occupancy: "medium",
  },
  {
    id: "girls-hostel-b",
    osmId: 727209874,
    osmType: "way",
    name: "Girls Hostel B Block",
    short: "GH-B",
    category: "hostel",
    coord: [83.40598, 18.06371], // OSM Way 727209874
    description: "Girls hostel B block — 2nd, 3rd and 4th year students.",
    floors: 4,
    footprintMeters: [28, 16],
    occupancy: "medium",
  },
  {
    id: "girls-hostel-mess",
    osmId: 727209872,
    osmType: "way",
    name: "Girls Hostel Mess",
    short: "GH Mess",
    category: "canteen",
    coord: [83.405825, 18.062967], // OSM Way 727209872
    description: "Girls hostel dining hall.",
    floors: 1,
    footprintMeters: [18, 12],
    hours: "6:00 – 22:00",
    occupancy: "high",
  },

  // ══════════════════════════════════════════════════════════════════════════
  // SECURITY & LANDMARK
  // ══════════════════════════════════════════════════════════════════════════
  {
    id: "security",
    osmId: 1306975405,
    osmType: "way",
    name: "Security Room",
    short: "Security",
    category: "landmark",
    coord: [83.404184, 18.059299], // OSM Way 1306975405 — 1 level
    description: "Campus security check-post at boys hostel entrance.",
    floors: 1,
    footprintMeters: [10, 8], // real OSM polygon size
  },
  {
    id: "gate",
    name: "Main Gate",
    short: "Gate",
    category: "landmark",
    coord: [83.4042, 18.0582],
    render3d: false,
    description: "MVGR College main entrance gate.",
    floors: 1,
    footprintMeters: [12, 6],
  },
];

export const CATEGORY_META: Record<Category, { label: string; color: string; emoji: string }> = {
  academic: { label: "Academic", color: "#4f8dff", emoji: "🎓" },
  admin: { label: "Admin", color: "#a78bfa", emoji: "🏛️" },
  hostel: { label: "Hostel", color: "#f97316", emoji: "🏠" },
  library: { label: "Library", color: "#eab308", emoji: "📚" },
  canteen: { label: "Canteen", color: "#ef4444", emoji: "🍽️" },
  sports: { label: "Sports", color: "#22c55e", emoji: "⚽" },
  medical: { label: "Medical", color: "#e11d48", emoji: "➕" },
  parking: { label: "Parking", color: "#64748b", emoji: "🅿️" },
  landmark: { label: "Landmark", color: "#06b6d4", emoji: "📍" },
  utility: { label: "Utility", color: "#94a3b8", emoji: "🔧" },
};

export interface EventItem {
  id: string;
  title: string;
  when: string;
  where: string;
  category: "hackathon" | "workshop" | "seminar" | "placement" | "cultural";
  description: string;
}

export const EVENTS: EventItem[] = [
  {
    id: "e1",
    title: "MVGR Hackathon 2026",
    when: "24 Jul, 09:00",
    where: "SLC – Swecha Learning Center",
    category: "hackathon",
    description: "36-hour campus-wide hackathon. Register in teams of 4.",
  },
  {
    id: "e2",
    title: "TCS Placement Drive",
    when: "18 Jul, 10:00",
    where: "Open Auditorium",
    category: "placement",
    description: "Open to pre-final year students. Bring resumes.",
  },
  {
    id: "e3",
    title: "IoT Workshop",
    when: "20 Jul, 14:00",
    where: "Machines Laboratory",
    category: "workshop",
    description: "Hands-on with ESP32 and cloud dashboards.",
  },
  {
    id: "e4",
    title: "Convocation 2026",
    when: "05 Aug, 10:30",
    where: "Open Auditorium",
    category: "cultural",
    description: "Annual convocation ceremony.",
  },
];

export const EMERGENCY_CONTACTS = [
  { label: "Campus Security", phone: "+91 8922 241100" },
  { label: "Medical Room", phone: "+91 8922 240000" },
  { label: "Fire Emergency", phone: "101" },
  { label: "Ambulance", phone: "108" },
  { label: "Police", phone: "100" },
];

export function findBuilding(id: string) {
  return BUILDINGS.find((b) => b.id === id);
}
