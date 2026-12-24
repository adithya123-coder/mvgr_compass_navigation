import type { FloorPlan } from "./types";

/**
 * Stub loader for indoor floor plans. Real data can be delivered as
 * /public/indoor/<buildingId>/<floor>.json following the FloorPlan schema.
 * Returns null when data is not available so callers can render a graceful
 * "no floor plan yet" state instead of a fake indoor map.
 */
export async function loadFloorPlan(
  buildingId: string,
  floor: number,
): Promise<FloorPlan | null> {
  try {
    const res = await fetch(`/indoor/${buildingId}/${floor}.json`);
    if (!res.ok) return null;
    return (await res.json()) as FloorPlan;
  } catch {
    return null;
  }
}

export function hasIndoorData(_buildingId: string): boolean {
  // Extension point — wire to a manifest when floor plans are available.
  return false;
}
