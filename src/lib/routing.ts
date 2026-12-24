import { distance, point, bearing } from "@turf/turf";

const WALKING_SPEED_MPS = 1.35;

export function computeRoute(
  from: [number, number],
  to: [number, number],
) {
  const meters = distance(point(from), point(to), { units: "kilometers" }) * 1000;
  const brng = bearing(point(from), point(to));
  const seconds = meters / WALKING_SPEED_MPS;
  return {
    meters,
    seconds,
    bearing: brng,
    coordinates: [from, to] as [number, number][],
  };
}

export function formatDistance(m: number) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(2)} km`;
}

export function formatDuration(sec: number) {
  const mins = Math.max(1, Math.round(sec / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export function turnHint(bearingDeg: number) {
  const b = ((bearingDeg % 360) + 360) % 360;
  if (b < 22.5 || b >= 337.5) return "Head north";
  if (b < 67.5) return "Head north-east";
  if (b < 112.5) return "Head east";
  if (b < 157.5) return "Head south-east";
  if (b < 202.5) return "Head south";
  if (b < 247.5) return "Head south-west";
  if (b < 292.5) return "Head west";
  return "Head north-west";
}
