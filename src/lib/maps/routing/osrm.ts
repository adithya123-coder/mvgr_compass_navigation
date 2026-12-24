import { routeOnCampusNetwork } from "./campus-network";
import type { CampusRoute, LngLat, ManeuverModifier, ManeuverType, RouteStep } from "./types";
import { instructionText } from "./instructions";

/**
 * FOSSGIS pedestrian router. The `routed-foot` path selects its foot graph;
 * `/route/v1/driving/` is the OSRM-compatible API path expected by that host.
 * The generic router.project-osrm.org demo is intentionally not used because
 * its profile is not selected by changing the `/foot/` URL segment.
 */
const FOOT_ROUTER_BASE = "https://routing.openstreetmap.de/routed-foot/route/v1/driving";
const WALKING_SPEED_MPS = 1.35;

interface OsrmManeuver {
  type: string;
  modifier?: string;
  location: LngLat;
}

interface OsrmStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver: OsrmManeuver;
}

interface OsrmLeg {
  distance: number;
  duration: number;
  steps: OsrmStep[];
}

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry: { coordinates: LngLat[]; type: "LineString" };
  legs: OsrmLeg[];
}

interface OsrmResponse {
  code: string;
  routes?: OsrmRoute[];
  message?: string;
}

function normalizeType(value: string): ManeuverType {
  const allowed: ManeuverType[] = [
    "depart",
    "arrive",
    "turn",
    "continue",
    "roundabout",
    "fork",
    "merge",
    "new_name",
    "end_of_road",
  ];
  return allowed.includes(value as ManeuverType) ? (value as ManeuverType) : "unknown";
}

function normalizeModifier(value?: string): ManeuverModifier {
  const normalized = value?.replace(/\s+/g, "_") as ManeuverModifier | undefined;
  const allowed: ManeuverModifier[] = [
    "left",
    "right",
    "slight_left",
    "slight_right",
    "sharp_left",
    "sharp_right",
    "straight",
    "uturn",
    "none",
  ];
  return normalized && allowed.includes(normalized) ? normalized : "none";
}

function parseOsrmRoute(route: OsrmRoute): CampusRoute {
  const steps: RouteStep[] = [];
  let index = 0;
  for (const leg of route.legs ?? []) {
    for (const step of leg.steps ?? []) {
      const type = normalizeType(step.maneuver.type);
      const modifier = normalizeModifier(step.maneuver.modifier);
      steps.push({
        id: `s${index++}`,
        text: instructionText(type, modifier, step.name),
        distance: step.distance,
        duration: step.duration,
        maneuverType: type,
        modifier,
        location: step.maneuver.location,
      });
    }
  }

  if (route.geometry?.coordinates?.length < 2) {
    throw new Error("The walking router returned an incomplete route geometry.");
  }

  return {
    coordinates: route.geometry.coordinates,
    distance: route.distance,
    duration: route.duration || route.distance / WALKING_SPEED_MPS,
    steps,
    source: "osrm-foot",
  };
}

function validateCoordinates(coord: LngLat, label: string) {
  if (
    !Array.isArray(coord) ||
    coord.length !== 2 ||
    !Number.isFinite(coord[0]) ||
    !Number.isFinite(coord[1]) ||
    coord[0] < -180 ||
    coord[0] > 180 ||
    coord[1] < -90 ||
    coord[1] > 90
  ) {
    throw new Error(`Invalid ${label} coordinate. Expected [longitude, latitude].`);
  }
}

export async function fetchRoute(
  from: LngLat,
  to: LngLat,
  signal?: AbortSignal,
): Promise<CampusRoute> {
  validateCoordinates(from, "origin");
  validateCoordinates(to, "destination");

  const coordinates = `${from[0]},${from[1]};${to[0]},${to[1]}`;
  const url = `${FOOT_ROUTER_BASE}/${coordinates}?alternatives=3&overview=full&geometries=geojson&steps=true&radiuses=80;80`;

  try {
    const response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Pedestrian router returned ${response.status}.`);

    const payload = (await response.json()) as OsrmResponse;
    const candidates = (payload.routes ?? [])
      .filter((candidate) => candidate.geometry?.coordinates?.length >= 2)
      .sort((a, b) => a.distance - b.distance || a.duration - b.duration);
    const shortest = candidates[0];
    if (!shortest) throw new Error(payload.message ?? "No pedestrian route was found.");
    return parseOsrmRoute(shortest);
  } catch (error) {
    if (signal?.aborted) throw error;

    // If the hosted pedestrian router cannot respond, use the shortest path
    // on the campus' OSM footway/path graph. Never draw a straight line through
    // buildings and present it as a walkable route.
    const campusRoute = await routeOnCampusNetwork(from, to);
    if (campusRoute) return campusRoute;

    const reason = error instanceof Error ? error.message : "Unknown routing error";
    throw new Error(`A verified walking route is unavailable. ${reason}`);
  }
}
