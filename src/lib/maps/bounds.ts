import type { LngLatBoundsLike } from "maplibre-gl";
import { CAMPUS_BOUNDS, CAMPUS_CENTER } from "@/lib/campus-data";

export const MIN_ZOOM = 17;
export const DEFAULT_ZOOM = 18.5;
export const MAX_ZOOM = 22;
export const DEFAULT_PITCH = 55;
/** Reduced pitch for mobile — prevents 3D fill-extrusion projection drift on small screens */
export const MOBILE_PITCH = 20;
export const DEFAULT_BEARING = -18;

// Pad campus bbox slightly so users can pan to edges without hitting the wall.
const PAD = 0.0008;
export const CAMPUS_MAX_BOUNDS: LngLatBoundsLike = [
  [CAMPUS_BOUNDS[0] - PAD, CAMPUS_BOUNDS[1] - PAD],
  [CAMPUS_BOUNDS[2] + PAD, CAMPUS_BOUNDS[3] + PAD],
];

export { CAMPUS_CENTER };
