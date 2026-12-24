export type LngLat = [number, number];

export type ManeuverType =
  | "depart"
  | "arrive"
  | "turn"
  | "continue"
  | "roundabout"
  | "fork"
  | "merge"
  | "new_name"
  | "end_of_road"
  | "unknown";

export type ManeuverModifier =
  | "left"
  | "right"
  | "slight_left"
  | "slight_right"
  | "sharp_left"
  | "sharp_right"
  | "straight"
  | "uturn"
  | "none";

export interface RouteStep {
  id: string;
  text: string;
  distance: number; // meters
  duration: number; // seconds
  maneuverType: ManeuverType;
  modifier: ManeuverModifier;
  location: LngLat; // where the maneuver occurs
}

export interface CampusRoute {
  coordinates: LngLat[];
  distance: number;
  duration: number;
  steps: RouteStep[];
  source: "osrm-foot" | "campus-network";
}

export interface RoutingProfile {
  profile: "foot" | "wheelchair";
}
