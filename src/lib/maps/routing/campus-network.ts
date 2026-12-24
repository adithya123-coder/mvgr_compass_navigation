import { CAMPUS_BOUNDS } from "@/lib/campus-data";
import { instructionText } from "./instructions";
import type { CampusRoute, LngLat, ManeuverModifier, RouteStep } from "./types";

const WALKING_SPEED_MPS = 1.35;
const SNAP_LIMIT_METERS = 45;
const NODE_PRECISION = 7;

interface OverpassNode {
  lat: number;
  lon: number;
}

interface OverpassWay {
  type: "way";
  id: number;
  tags?: Record<string, string>;
  geometry?: OverpassNode[];
}

interface OverpassResponse {
  elements?: OverpassWay[];
}

interface GraphNode {
  coord: LngLat;
  neighbors: Map<string, number>;
}

interface GraphEdge {
  id: string;
  a: string;
  b: string;
  length: number;
}

interface CampusGraph {
  nodes: Map<string, GraphNode>;
  edges: GraphEdge[];
}

interface SnapResult {
  edge: GraphEdge;
  coord: LngLat;
  fraction: number;
  distance: number;
}

let campusGraphPromise: Promise<CampusGraph | null> | null = null;

function nodeKey(coord: LngLat): string {
  return `${coord[0].toFixed(NODE_PRECISION)},${coord[1].toFixed(NODE_PRECISION)}`;
}

function distanceMeters(a: LngLat, b: LngLat): number {
  const radius = 6_371_000;
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(b[1] - a[1]);
  const dLng = radians(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a[1])) * Math.cos(radians(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(h));
}

function addGraphEdge(graph: CampusGraph, a: LngLat, b: LngLat) {
  const aKey = nodeKey(a);
  const bKey = nodeKey(b);
  if (aKey === bKey) return;

  if (!graph.nodes.has(aKey)) graph.nodes.set(aKey, { coord: a, neighbors: new Map() });
  if (!graph.nodes.has(bKey)) graph.nodes.set(bKey, { coord: b, neighbors: new Map() });

  const length = distanceMeters(a, b);
  if (!Number.isFinite(length) || length <= 0) return;

  graph.nodes.get(aKey)!.neighbors.set(bKey, length);
  graph.nodes.get(bKey)!.neighbors.set(aKey, length);
}

async function fetchCampusGraph(): Promise<CampusGraph | null> {
  const [west, south, east, north] = CAMPUS_BOUNDS;
  const query = `[out:json][timeout:25];
way["highway"~"^(footway|path|pedestrian|steps|living_street|residential|service|unclassified|track|road|tertiary|tertiary_link)$"](${south},${west},${north},${east});
out geom;`;

  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      });
      if (!response.ok) continue;

      const data = (await response.json()) as OverpassResponse;
      const ways = (data.elements ?? []).filter(
        (item): item is OverpassWay => item.type === "way" && (item.geometry?.length ?? 0) >= 2,
      );
      const graph: CampusGraph = { nodes: new Map(), edges: [] };
      const edgeIds = new Set<string>();

      for (const way of ways) {
        const geometry = way.geometry ?? [];
        for (let index = 1; index < geometry.length; index += 1) {
          const a: LngLat = [geometry[index - 1].lon, geometry[index - 1].lat];
          const b: LngLat = [geometry[index].lon, geometry[index].lat];
          const aKey = nodeKey(a);
          const bKey = nodeKey(b);
          const id = aKey < bKey ? `${aKey}|${bKey}` : `${bKey}|${aKey}`;
          if (edgeIds.has(id)) continue;
          edgeIds.add(id);
          addGraphEdge(graph, a, b);
          graph.edges.push({ id, a: aKey, b: bKey, length: distanceMeters(a, b) });
        }
      }

      if (graph.nodes.size >= 2 && graph.edges.length >= 1) return graph;
    } catch {
      // Try the secondary Overpass instance. No straight-line route is ever
      // returned when both pedestrian-network sources are unavailable.
    }
  }

  return null;
}

function getCampusGraph(): Promise<CampusGraph | null> {
  if (!campusGraphPromise) {
    campusGraphPromise = fetchCampusGraph()
      .then((graph) => {
        // Let a later navigation retry when Overpass is temporarily unavailable.
        if (!graph) campusGraphPromise = null;
        return graph;
      })
      .catch(() => {
        campusGraphPromise = null;
        return null;
      });
  }
  return campusGraphPromise;
}

function projectOnSegment(
  point: LngLat,
  a: LngLat,
  b: LngLat,
): { coord: LngLat; fraction: number; distance: number } {
  const latitude = (point[1] + a[1] + b[1]) / 3;
  const metersPerLng = 111_320 * Math.cos((latitude * Math.PI) / 180);
  const metersPerLat = 111_320;
  const ax = a[0] * metersPerLng;
  const ay = a[1] * metersPerLat;
  const bx = b[0] * metersPerLng;
  const by = b[1] * metersPerLat;
  const px = point[0] * metersPerLng;
  const py = point[1] * metersPerLat;
  const dx = bx - ax;
  const dy = by - ay;
  const denominator = dx * dx + dy * dy;
  const fraction =
    denominator === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / denominator));
  const coord: LngLat = [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
  return { coord, fraction, distance: distanceMeters(point, coord) };
}

function snapToGraph(graph: CampusGraph, coord: LngLat): SnapResult | null {
  let best: SnapResult | null = null;
  for (const edge of graph.edges) {
    const a = graph.nodes.get(edge.a)?.coord;
    const b = graph.nodes.get(edge.b)?.coord;
    if (!a || !b) continue;
    const projected = projectOnSegment(coord, a, b);
    if (!best || projected.distance < best.distance) {
      best = { edge, ...projected };
    }
  }
  return best && best.distance <= SNAP_LIMIT_METERS ? best : null;
}

function dijkstra(
  adjacency: Map<string, Map<string, number>>,
  start: string,
  destination: string,
): string[] | null {
  const distances = new Map<string, number>([[start, 0]]);
  const previous = new Map<string, string>();
  const visited = new Set<string>();

  while (true) {
    let current: string | null = null;
    let currentDistance = Infinity;
    for (const [key, value] of distances) {
      if (!visited.has(key) && value < currentDistance) {
        current = key;
        currentDistance = value;
      }
    }
    if (!current) return null;
    if (current === destination) break;
    visited.add(current);

    for (const [neighbor, weight] of adjacency.get(current) ?? []) {
      if (visited.has(neighbor)) continue;
      const candidate = currentDistance + weight;
      if (candidate < (distances.get(neighbor) ?? Infinity)) {
        distances.set(neighbor, candidate);
        previous.set(neighbor, current);
      }
    }
  }

  const path = [destination];
  let cursor = destination;
  while (cursor !== start) {
    const parent = previous.get(cursor);
    if (!parent) return null;
    path.push(parent);
    cursor = parent;
  }
  return path.reverse();
}

function turnModifier(incoming: number, outgoing: number): ManeuverModifier | null {
  const delta = ((outgoing - incoming + 540) % 360) - 180;
  const amount = Math.abs(delta);
  if (amount < 32) return null;
  if (amount >= 145) return delta > 0 ? "sharp_right" : "sharp_left";
  if (amount >= 68) return delta > 0 ? "right" : "left";
  return delta > 0 ? "slight_right" : "slight_left";
}

function bearing(from: LngLat, to: LngLat): number {
  const radians = (value: number) => (value * Math.PI) / 180;
  const y = Math.sin(radians(to[0] - from[0])) * Math.cos(radians(to[1]));
  const x =
    Math.cos(radians(from[1])) * Math.sin(radians(to[1])) -
    Math.sin(radians(from[1])) * Math.cos(radians(to[1])) * Math.cos(radians(to[0] - from[0]));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function createSteps(coordinates: LngLat[], totalDistance: number): RouteStep[] {
  const steps: RouteStep[] = [
    {
      id: "s0",
      text: instructionText("depart", "straight"),
      distance: 0,
      duration: 0,
      maneuverType: "depart",
      modifier: "straight",
      location: coordinates[0],
    },
  ];

  let index = 1;
  let previousManeuverDistance = 0;
  let walked = 0;
  for (let i = 1; i < coordinates.length - 1; i += 1) {
    walked += distanceMeters(coordinates[i - 1], coordinates[i]);
    const modifier = turnModifier(
      bearing(coordinates[i - 1], coordinates[i]),
      bearing(coordinates[i], coordinates[i + 1]),
    );
    if (!modifier) continue;
    const segmentDistance = Math.max(0, walked - previousManeuverDistance);
    steps.push({
      id: `s${index++}`,
      text: instructionText("turn", modifier),
      distance: segmentDistance,
      duration: segmentDistance / WALKING_SPEED_MPS,
      maneuverType: "turn",
      modifier,
      location: coordinates[i],
    });
    previousManeuverDistance = walked;
  }

  steps.push({
    id: `s${index}`,
    text: instructionText("arrive", "none"),
    distance: Math.max(0, totalDistance - previousManeuverDistance),
    duration: Math.max(0, totalDistance - previousManeuverDistance) / WALKING_SPEED_MPS,
    maneuverType: "arrive",
    modifier: "none",
    location: coordinates[coordinates.length - 1],
  });
  return steps;
}

/** Shortest-distance fallback over mapped campus footways and walkable roads. */
export async function routeOnCampusNetwork(from: LngLat, to: LngLat): Promise<CampusRoute | null> {
  const graph = await getCampusGraph();
  if (!graph) return null;

  const startSnap = snapToGraph(graph, from);
  const endSnap = snapToGraph(graph, to);
  if (!startSnap || !endSnap) return null;

  const adjacency = new Map<string, Map<string, number>>();
  for (const [key, node] of graph.nodes) adjacency.set(key, new Map(node.neighbors));

  const startKey = "__campus_route_start__";
  const endKey = "__campus_route_end__";
  adjacency.set(startKey, new Map());
  adjacency.set(endKey, new Map());

  const connectSnap = (virtualKey: string, snap: SnapResult) => {
    const firstWeight = snap.edge.length * snap.fraction;
    const secondWeight = snap.edge.length * (1 - snap.fraction);
    adjacency.get(virtualKey)!.set(snap.edge.a, firstWeight);
    adjacency.get(virtualKey)!.set(snap.edge.b, secondWeight);
    adjacency.get(snap.edge.a)?.set(virtualKey, firstWeight);
    adjacency.get(snap.edge.b)?.set(virtualKey, secondWeight);
  };
  connectSnap(startKey, startSnap);
  connectSnap(endKey, endSnap);

  // When both endpoints snap to the same mapped segment, allow the direct
  // segment portion instead of forcing a detour via either end node.
  if (startSnap.edge.id === endSnap.edge.id) {
    const direct = Math.abs(startSnap.fraction - endSnap.fraction) * startSnap.edge.length;
    adjacency.get(startKey)!.set(endKey, direct);
    adjacency.get(endKey)!.set(startKey, direct);
  }

  const path = dijkstra(adjacency, startKey, endKey);
  if (!path) return null;

  // Keep the user-side connector short, but end on the nearest mapped
  // walkway. Appending the building centroid here could draw a false straight
  // segment across the building footprint.
  const coordinates: LngLat[] = [from];
  const append = (coord: LngLat) => {
    const last = coordinates[coordinates.length - 1];
    if (distanceMeters(last, coord) > 0.25) coordinates.push(coord);
  };
  append(startSnap.coord);
  for (const key of path) {
    if (key === startKey || key === endKey) continue;
    const coord = graph.nodes.get(key)?.coord;
    if (coord) append(coord);
  }
  append(endSnap.coord);

  if (coordinates.length < 2) return null;
  const distance = coordinates
    .slice(1)
    .reduce((sum, coord, index) => sum + distanceMeters(coordinates[index], coord), 0);
  return {
    coordinates,
    distance,
    duration: distance / WALKING_SPEED_MPS,
    steps: createSteps(coordinates, distance),
    source: "campus-network",
  };
}
