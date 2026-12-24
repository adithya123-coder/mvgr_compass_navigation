import { lineString, nearestPointOnLine, point, length } from "@turf/turf";
import type { CampusRoute, LngLat, RouteStep } from "./types";

const OFF_ROUTE_METERS = 25;

export interface ProgressState {
  offRoute: boolean;
  distanceToRoute: number;
  remainingMeters: number;
  currentStep: RouteStep | null;
  nextStep: RouteStep | null;
  distanceToNextStep: number;
}

export function computeProgress(
  route: CampusRoute,
  user: LngLat,
): ProgressState {
  if (route.coordinates.length < 2) {
    return {
      offRoute: false,
      distanceToRoute: 0,
      remainingMeters: route.distance,
      currentStep: route.steps[0] ?? null,
      nextStep: route.steps[1] ?? null,
      distanceToNextStep: 0,
    };
  }
  const line = lineString(route.coordinates);
  const snapped = nearestPointOnLine(line, point(user), { units: "kilometers" });
  const distanceToRoute = (snapped.properties.dist ?? 0) * 1000;
  const location = snapped.properties.location ?? 0; // km along line
  const remainingMeters = Math.max(0, length(line, { units: "kilometers" }) * 1000 - location * 1000);

  // Pick current step by nearest upcoming maneuver location.
  let currentIdx = 0;
  let bestDist = Infinity;
  route.steps.forEach((s, i) => {
    const d = haversine(user, s.location);
    if (d < bestDist) {
      bestDist = d;
      currentIdx = i;
    }
  });
  const currentStep = route.steps[currentIdx] ?? null;
  const nextStep = route.steps[currentIdx + 1] ?? null;
  const distanceToNextStep = nextStep ? haversine(user, nextStep.location) : 0;

  return {
    offRoute: distanceToRoute > OFF_ROUTE_METERS,
    distanceToRoute,
    remainingMeters,
    currentStep,
    nextStep,
    distanceToNextStep,
  };
}

function haversine(a: LngLat, b: LngLat) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
