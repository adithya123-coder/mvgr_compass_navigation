/**
 * Indoor navigation data model. Real floor plans have not been provided
 * yet — these interfaces are the extension point for dropping them in later
 * without touching UI code. See `loader.ts` for the load contract.
 */

export type FloorLevel = 0 | 1 | 2 | 3;

export type IndoorPoiType =
  | "room"
  | "lab"
  | "faculty"
  | "washroom"
  | "stairs"
  | "elevator"
  | "emergency_exit"
  | "entrance";

export interface IndoorPoi {
  id: string;
  buildingId: string;
  floor: FloorLevel;
  type: IndoorPoiType;
  name: string;
  /** Local floor coordinates in meters from building origin. */
  x: number;
  y: number;
  accessible?: boolean;
}

export interface FloorPlan {
  buildingId: string;
  floor: FloorLevel;
  /** GeoJSON-like outline in local meters. Optional until surveyed. */
  outline?: Array<[number, number]>;
  pois: IndoorPoi[];
}

export interface IndoorRoutePreferences {
  wheelchair?: boolean;
  avoidStairs?: boolean;
}
