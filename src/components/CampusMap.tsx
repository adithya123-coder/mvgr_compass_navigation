import { useEffect, useRef, useState, useCallback } from "react";
import maplibregl, { Map as MLMap, Marker, NavigationControl } from "maplibre-gl";
import {
  BUILDINGS,
  CAMPUS_BOUNDS,
  CAMPUS_CENTER,
  CATEGORY_META,
  type Building,
} from "@/lib/campus-data";
import { CAMPUS_STYLE } from "@/lib/maps/style";
import {
  CAMPUS_MAX_BOUNDS,
  DEFAULT_BEARING,
  DEFAULT_PITCH,
  MOBILE_PITCH,
  DEFAULT_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
} from "@/lib/maps/bounds";
import { loadCampusGis, registerCampusLayers } from "@/lib/maps/campus-gis";
import { useFollowMode } from "@/lib/maps/gps/useFollowMode";

// ─── Overpass OSM Buildings Loader ──────────────────────────────────────────

interface OSMBuildingResult {
  geojson: GeoJSON.FeatureCollection;
  /** Map from campus building ID → real OSM centroid [lng, lat] */
  centroids: Map<string, [number, number]>;
}

const EMPTY_BUILDINGS: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

// Keep the last verified campus footprints on-device. The map can render these
// immediately on repeat visits while the live OSM refresh happens in background.
const OSM_BUILDINGS_CACHE_KEY = "mvgr:osm-building-footprints:v1";
interface CachedOSMBuildings {
  savedAt: number;
  geojson: GeoJSON.FeatureCollection;
  centroids: [string, [number, number]][];
}

function readCachedOSMBuildings(): OSMBuildingResult | null {
  try {
    const raw = localStorage.getItem(OSM_BUILDINGS_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedOSMBuildings;
    if (
      !cached ||
      !cached.geojson ||
      cached.geojson.type !== "FeatureCollection" ||
      !Array.isArray(cached.geojson.features) ||
      !Array.isArray(cached.centroids)
    )
      return null;
    return { geojson: cached.geojson, centroids: new Map(cached.centroids) };
  } catch {
    return null;
  }
}

function writeCachedOSMBuildings(result: OSMBuildingResult): void {
  try {
    const cache: CachedOSMBuildings = {
      savedAt: Date.now(),
      geojson: result.geojson,
      centroids: Array.from(result.centroids.entries()),
    };
    localStorage.setItem(OSM_BUILDINGS_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage may be disabled or full; live map rendering must still work.
  }
}

/**
 * Extract closed outer rings from an OSM way or multipolygon relation.
 * Relations can contain several open outer way segments, so stitch matching
 * endpoints before creating GeoJSON. Incomplete rings are ignored rather than
 * being artificially closed across the campus.
 */
function extractPolygonRings(el: OverpassElement): [number, number][][] | null {
  const segments: [number, number][][] = [];
  if (el.type === "way") {
    if (!el.geometry || el.geometry.length < 4) return null;
    segments.push(el.geometry.map((point) => [point.lon, point.lat]));
  } else if (el.type === "relation") {
    for (const member of el.members ?? []) {
      if (
        member.type !== "way" ||
        member.role !== "outer" ||
        !member.geometry ||
        member.geometry.length < 2
      )
        continue;
      segments.push(member.geometry.map((point) => [point.lon, point.lat]));
    }
  } else {
    return null;
  }

  const samePoint = (a: [number, number], b: [number, number]) =>
    Math.abs(a[0] - b[0]) < 1e-8 && Math.abs(a[1] - b[1]) < 1e-8;
  const rings: [number, number][][] = [];

  while (segments.length) {
    const ring = segments.shift()!;
    let changed = true;
    while (!samePoint(ring[0], ring[ring.length - 1]) && changed) {
      changed = false;
      for (let index = 0; index < segments.length; index += 1) {
        const segment = segments[index];
        const first = segment[0];
        const last = segment[segment.length - 1];
        const ringFirst = ring[0];
        const ringLast = ring[ring.length - 1];

        if (samePoint(ringLast, first)) {
          ring.push(...segment.slice(1));
        } else if (samePoint(ringLast, last)) {
          ring.push(...segment.slice(0, -1).reverse());
        } else if (samePoint(ringFirst, last)) {
          ring.unshift(...segment.slice(0, -1));
        } else if (samePoint(ringFirst, first)) {
          ring.unshift(...segment.slice(1).reverse());
        } else {
          continue;
        }
        segments.splice(index, 1);
        changed = true;
        break;
      }
    }

    if (ring.length < 4 || !samePoint(ring[0], ring[ring.length - 1])) continue;
    const [campW, campS, campE, campN] = CAMPUS_BOUNDS;
    const pad = 0.002;
    const valid = ring.every(
      (point) =>
        point[0] >= campW - pad &&
        point[0] <= campE + pad &&
        point[1] >= campS - pad &&
        point[1] <= campN + pad,
    );
    if (valid) rings.push(ring);
  }

  return rings.length ? rings : null;
}

function isPointInsideRing(point: [number, number], ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersects =
      yi > point[1] !== yj > point[1] &&
      point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi || Number.EPSILON) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function ringCentroid(coords: [number, number][]): [number, number] {
  const openRing =
    coords.length > 1 &&
    Math.abs(coords[0][0] - coords[coords.length - 1][0]) < 1e-10 &&
    Math.abs(coords[0][1] - coords[coords.length - 1][1]) < 1e-10
      ? coords.slice(0, -1)
      : coords;

  // Area-weighted polygon centroid is more stable than averaging vertices,
  // especially for irregular footprints with long or angled sides.
  let twiceArea = 0;
  let centroidLng = 0;
  let centroidLat = 0;
  for (let index = 0; index < openRing.length; index += 1) {
    const current = openRing[index];
    const next = openRing[(index + 1) % openRing.length];
    const cross = current[0] * next[1] - next[0] * current[1];
    twiceArea += cross;
    centroidLng += (current[0] + next[0]) * cross;
    centroidLat += (current[1] + next[1]) * cross;
  }

  if (Math.abs(twiceArea) > 1e-12) {
    return [centroidLng / (3 * twiceArea), centroidLat / (3 * twiceArea)];
  }
  return [
    openRing.reduce((sum, point) => sum + point[0], 0) / Math.max(1, openRing.length),
    openRing.reduce((sum, point) => sum + point[1], 0) / Math.max(1, openRing.length),
  ];
}

async function postOverpass(query: string, signal?: AbortSignal): Promise<OverpassResult> {
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ];
  // Race the two public instances instead of waiting for one slow server to
  // time out before trying the other. A slow instance is bounded to 12 seconds.
  const requests = endpoints.map(async (endpoint) => {
    const timeout = AbortSignal.timeout(12_000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    // Overpass expects a form-encoded `data` field.
    const response = await fetch(endpoint, {
      method: "POST",
      body: new URLSearchParams({ data: query }),
      signal: requestSignal,
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    });
    if (!response.ok) throw new Error(`Overpass ${response.status}`);
    const payload = (await response.json()) as OverpassResult;
    if (!Array.isArray(payload.elements)) throw new Error("Invalid Overpass response");
    return payload;
  });

  try {
    return await Promise.any(requests);
  } catch (error) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    throw error instanceof Error ? error : new Error("Overpass unavailable");
  }
}

async function fetchOSMBuildings(signal?: AbortSignal): Promise<OSMBuildingResult> {
  // Never show guessed rectangles as if they were measured building footprints.
  // Only polygons returned by the campus OSM query are added to the 3D layer.
  const buildingFeaturesMap = new Map<string, GeoJSON.Feature>();
  const centroids = new Map<string, [number, number]>();

  try {
    const exactWayIds = BUILDINGS.filter((building) => building.osmType === "way")
      .map((building) => building.osmId)
      .filter((id): id is number => typeof id === "number");
    const exactRelationIds = BUILDINGS.filter((building) => building.osmType === "relation")
      .map((building) => building.osmId)
      .filter((id): id is number => typeof id === "number");
    const approximateAnchors = BUILDINGS.filter(
      (building) => !building.osmId && building.render3d !== false,
    );
    const queryParts = [
      ...(exactWayIds.length ? [`way(id:${exactWayIds.join(",")});`] : []),
      ...(exactRelationIds.length ? [`relation(id:${exactRelationIds.join(",")});`] : []),
      ...approximateAnchors.flatMap((building) => {
        const [lng, lat] = building.coord;
        return [
          `way["building"](around:65,${lat},${lng});`,
          `relation["building"](around:65,${lat},${lng});`,
        ];
      }),
    ];
    const query = `[out:json][timeout:15];\n(\n${queryParts.join("\n")}\n);\nout body geom;`;
    const data = await postOverpass(query, signal);
    const matchedBuildingIds = new Set<string>();
    const usedOsmIds = new Set<string>();

    // Match mapped blocks by their exact OSM element ID first. This prevents a
    // neighbouring building from stealing a department block just because its
    // manually-entered centre happened to be closer to that polygon.
    for (const element of data.elements) {
      if (element.type !== "way" && element.type !== "relation") continue;
      const osmKey = `${element.type}/${element.id}`;
      if (usedOsmIds.has(osmKey)) continue;
      const rings = extractPolygonRings(element);
      if (!rings) continue;
      const coords = rings.reduce(
        (largest, ring) => (ring.length > largest.length ? ring : largest),
        rings[0],
      );

      const exactMatch = BUILDINGS.find(
        (building) =>
          building.osmId === element.id &&
          building.osmType === element.type &&
          !matchedBuildingIds.has(building.id),
      );

      const [centerLng, centerLat] = ringCentroid(coords);
      let matchedBuilding: Building | undefined = exactMatch;

      // Keep proximity matching only for locations that do not yet have a
      // verified OSM element reference (for example some campus landmarks).
      if (!matchedBuilding) {
        const hasKnownReference = BUILDINGS.some(
          (building) => building.osmId === element.id && building.osmType === element.type,
        );
        if (hasKnownReference) continue;

        let minDistance = Infinity;

        for (const building of BUILDINGS) {
          if (building.osmId || building.render3d === false || matchedBuildingIds.has(building.id))
            continue;
          // A manually estimated point must actually fall inside the candidate
          // OSM footprint. A nearest-centre-only match can attach a label to a
          // neighbouring building when two campus blocks are close together.
          if (!rings.some((ring) => isPointInsideRing(building.coord, ring))) continue;
          const metersPerLng = Math.cos((centerLat * Math.PI) / 180) * 111320;
          const dx = (building.coord[0] - centerLng) * metersPerLng;
          const dy = (building.coord[1] - centerLat) * 111320;
          const distance = Math.hypot(dx, dy);
          const radius =
            building.footprintMeters && Math.max(...building.footprintMeters) >= 40 ? 55 : 30;

          if (distance < radius && distance < minDistance) {
            minDistance = distance;
            matchedBuilding = building;
          }
        }
      }

      if (!matchedBuilding) continue;
      matchedBuildingIds.add(matchedBuilding.id);
      usedOsmIds.add(osmKey);
      centroids.set(matchedBuilding.id, [centerLng, centerLat]);

      const parsedLevels = Number.parseInt(element.tags?.["building:levels"] ?? "", 10);
      const levels =
        Number.isFinite(parsedLevels) && parsedLevels > 0
          ? parsedLevels
          : (matchedBuilding.floors ?? 3);
      const parsedHeight = Number.parseFloat(element.tags?.height ?? "");
      const height =
        Number.isFinite(parsedHeight) && parsedHeight > 0 ? parsedHeight : levels * 4.2;
      const color = CATEGORY_META[matchedBuilding.category].color;

      buildingFeaturesMap.set(matchedBuilding.id, {
        type: "Feature",
        id: matchedBuilding.id,
        properties: { buildingId: matchedBuilding.id, height: Math.max(height, 3), color },
        geometry:
          rings.length === 1
            ? { type: "Polygon", coordinates: [rings[0]] }
            : { type: "MultiPolygon", coordinates: rings.map((ring) => [ring]) },
      });
    }

    for (const building of BUILDINGS) {
      if (!matchedBuildingIds.has(building.id)) {
        console.info("[CampusMap] No verified OSM footprint loaded for block:", building.id);
      }
    }
  } catch (error) {
    if (!signal?.aborted) {
      console.warn(
        "[CampusMap] OSM building footprints unavailable; 3D building geometry is withheld to avoid inaccurate placement.",
        error,
      );
    }
  }

  return {
    geojson: { type: "FeatureCollection", features: Array.from(buildingFeaturesMap.values()) },
    centroids,
  };
}

// Overpass API response types
interface OverpassNode {
  lat: number;
  lon: number;
}
interface OverpassMember {
  type: "way" | "relation" | "node";
  ref: number;
  role: string;
  geometry?: OverpassNode[];
}
interface OverpassElement {
  type: "way" | "relation" | "node";
  id: number;
  tags?: Record<string, string>;
  geometry?: OverpassNode[]; // ways: direct geometry
  members?: OverpassMember[]; // relations: member ways
}
interface OverpassResult {
  elements: OverpassElement[];
}

// ─── Component ───────────────────────────────────────────────────────────────
interface Props {
  selectedId?: string | null;
  route?: [number, number][] | null;
  userLocation?: [number, number] | null;
  userAccuracy?: number | null;
  userHeading?: number | null;
  follow?: boolean;
  mapType?: "dark" | "satellite";
  onSelect?: (b: Building) => void;
  onBuildingPositionsChange?: (positions: Map<string, [number, number]>) => void;
  onUserGesture?: () => void;
  onReady?: (map: MLMap) => void;
  interactive?: boolean;
}

export function CampusMap({
  selectedId,
  route,
  userLocation,
  userAccuracy,
  userHeading,
  follow = false,
  mapType = "dark",
  onSelect,
  onBuildingPositionsChange,
  onUserGesture,
  onReady,
  interactive = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const userMarkerRef = useRef<Marker | null>(null);
  const accuracyMarkerRef = useRef<Marker | null>(null);
  const destMarkerRef = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  // Stores real OSM centroids keyed by campus building id
  const [osmCentroids, setOsmCentroids] = useState<Map<string, [number, number]>>(new Map());
  const osmFeaturesRef = useRef<GeoJSON.Feature[]>([]);

  // ── Map initialisation ───────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;
    // Keep the camera flatter on phones so tall extrusion tops do not visually
    // drift far away from their ground footprints in the narrow viewport.
    const mobileViewportQuery = window.matchMedia("(max-width: 767px), (pointer: coarse)");
    let isMobileViewport = mobileViewportQuery.matches;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: CAMPUS_STYLE,
      center: CAMPUS_CENTER,
      zoom: DEFAULT_ZOOM,
      pitch: isMobileViewport ? MOBILE_PITCH : DEFAULT_PITCH,
      bearing: DEFAULT_BEARING,
      maxBounds: CAMPUS_MAX_BOUNDS,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      interactive,
      attributionControl: { compact: true },
      // ── DPR fix: explicit pixelRatio prevents WebGL coordinate drift on
      // high-DPR mobile screens (2×–3× retina displays).
      pixelRatio: window.devicePixelRatio || 1,
      // ── Mobile WebGL fixes (MapLibre v5 API) ─────────────────────────────
      canvasContextAttributes: {
        antialias: false, // Reduces GPU memory pressure on mobile
        powerPreference: "high-performance",
        failIfMajorPerformanceCaveat: false, // Prevents blank map on low-end GPUs
      },
    });

    // ── ResizeObserver: fixes blank map on mobile after layout settles ────
    const resizeMapForViewport = () => {
      map.resize();
      const nextIsMobile = mobileViewportQuery.matches;
      if (nextIsMobile !== isMobileViewport) {
        isMobileViewport = nextIsMobile;
        map.setPitch(isMobileViewport ? MOBILE_PITCH : DEFAULT_PITCH);
      }
    };
    const resizeObserver = new ResizeObserver(resizeMapForViewport);
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    // ── VisualViewport resize: fixes misalignment when mobile address bar
    // collapses/expands (Safari/Chrome on iOS & Android).
    const onVisualViewportResize = () => {
      if (mapRef.current) mapRef.current.resize();
    };
    window.visualViewport?.addEventListener("resize", onVisualViewportResize);
    window.addEventListener("orientationchange", resizeMapForViewport);

    map.addControl(
      new NavigationControl({ showCompass: true, showZoom: false, visualizePitch: true }),
      "top-right",
    );

    const osmAbortController = new AbortController();
    map.on("load", async () => {
      // Force resize on load — fixes iOS Safari blank canvas (0×0 container at mount time)
      map.resize();
      // ── Route source + layers ──────────────────────────────────────────
      map.addSource("route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "route-glow",
        type: "line",
        source: "route",
        paint: { "line-color": "#00d4ff", "line-width": 26, "line-opacity": 0.18, "line-blur": 12 },
        layout: { "line-cap": "round", "line-join": "round" },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        paint: { "line-color": "#00d4ff", "line-width": 7, "line-opacity": 0.95 },
        layout: { "line-cap": "round", "line-join": "round" },
      });
      map.addLayer({
        id: "route-highlight",
        type: "line",
        source: "route",
        paint: { "line-color": "#ffffff", "line-width": 2.5, "line-opacity": 0.65 },
        layout: { "line-cap": "round", "line-join": "round" },
      });

      // ── 3-D Campus Building Blocks ──────────────────────────────────
      map.addSource("osm-buildings", {
        type: "geojson",
        data: EMPTY_BUILDINGS,
      });
      map.addLayer({
        id: "buildings-shadow",
        type: "fill",
        source: "osm-buildings",
        paint: { "fill-color": "#000020", "fill-opacity": 0.55 },
      });
      map.addLayer({
        id: "buildings-3d",
        type: "fill-extrusion",
        source: "osm-buildings",
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.82,
          "fill-extrusion-vertical-gradient": true,
        },
      });

      // Selected building highlight source
      map.addSource("selected-building", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "buildings-selected",
        type: "fill-extrusion",
        source: "selected-building",
        paint: {
          "fill-extrusion-color": "#ffffff",
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.95,
          "fill-extrusion-vertical-gradient": true,
        },
      });

      // Render cached, previously verified footprints immediately. This avoids
      // a 15–20 second empty 3D layer on repeat visits or slow mobile networks.
      const cachedBuildings = readCachedOSMBuildings();
      if (cachedBuildings) {
        (map.getSource("osm-buildings") as maplibregl.GeoJSONSource).setData(
          cachedBuildings.geojson,
        );
        osmFeaturesRef.current = cachedBuildings.geojson.features;
        setOsmCentroids(cachedBuildings.centroids);
        onBuildingPositionsChange?.(cachedBuildings.centroids);
      }

      // Do not block map readiness or 3D loading on optional GIS overlay files.
      setReady(true);
      onReady?.(map);
      void loadCampusGis().then((gis) => {
        if (!osmAbortController.signal.aborted && mapRef.current === map) {
          registerCampusLayers(map, gis);
        }
      });

      // Refresh live OSM geometry in the background; the routes and their
      // calculation code are deliberately untouched.
      fetchOSMBuildings(osmAbortController.signal)
        .then((result) => {
          if (osmAbortController.signal.aborted || !map.getSource("osm-buildings")) return;
          writeCachedOSMBuildings(result);
          (map.getSource("osm-buildings") as maplibregl.GeoJSONSource).setData(result.geojson);
          osmFeaturesRef.current = result.geojson.features;
          setOsmCentroids(result.centroids);
          onBuildingPositionsChange?.(result.centroids);
        })
        .catch((e) => {
          if (e.name !== "AbortError") console.warn("Overpass fetch failed:", e);
        });
    });

    mapRef.current = map;
    return () => {
      osmAbortController.abort();
      resizeObserver.disconnect();
      window.visualViewport?.removeEventListener("resize", onVisualViewportResize);
      window.removeEventListener("orientationchange", resizeMapForViewport);
      destMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Satellite / Dark map type toggle ─────────────────────────────────────
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current;
    if (map.getLayer("osm")) {
      map.setLayoutProperty("osm", "visibility", mapType === "satellite" ? "none" : "visible");
    }
    if (map.getLayer("satellite")) {
      map.setLayoutProperty(
        "satellite",
        "visibility",
        mapType === "satellite" ? "visible" : "none",
      );
    }
  }, [ready, mapType]);

  // ── Building label markers — repositioned to real OSM centroids ──────────
  // Re-runs whenever osmCentroids update (after Overpass fetch) OR onSelect changes.
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current;
    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = BUILDINGS.map((b) => {
      const meta = CATEGORY_META[b.category];
      // Use the real OSM centroid if available, otherwise fall back to our stored coord
      const lngLat: [number, number] = osmCentroids.get(b.id) ?? b.coord;

      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", b.name);
      el.className =
        "group relative flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-1 text-[11px] font-semibold text-white shadow-lg transition-transform hover:scale-105";
      el.style.background = "rgba(8,14,28,0.88)";
      el.style.border = "1px solid rgba(255,255,255,0.14)";
      el.style.backdropFilter = "blur(10px)";
      el.innerHTML = `
        <span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:9999px;background:${meta.color};font-size:11px;">${meta.emoji}</span>
        <span>${b.short ?? b.name}</span>
      `;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelect?.(b);
      });
      return new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(lngLat).addTo(map);
    });
  }, [ready, onSelect, osmCentroids]);

  // ── Selected building: highlight real OSM footprint + fly-to ────────────
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current;

    if (!selectedId) {
      const src = map.getSource("selected-building") as maplibregl.GeoJSONSource | undefined;
      src?.setData({ type: "FeatureCollection", features: [] });
      return;
    }

    const b = BUILDINGS.find((x) => x.id === selectedId);
    if (!b) return;

    // Fly to the real centroid (or our coord as fallback)
    const flyTarget = osmCentroids.get(b.id) ?? b.coord;
    map.flyTo({ center: flyTarget, zoom: 19, speed: 0.9 });

    // Bug fix: look up the building feature by its stored `buildingId` property
    // rather than by spatial centroid proximity, which can match a tile fragment
    // of a neighbouring building when the source is split across tile boundaries.
    // Use the complete original GeoJSON feature. querySourceFeatures can
    // return tile-clipped fragments, which made a selected 3D block look cut
    // off or misaligned at some zoom levels and on mobile.
    const matched = osmFeaturesRef.current.find(
      (feature) => feature.properties?.buildingId === selectedId,
    );

    const selSrc = map.getSource("selected-building") as maplibregl.GeoJSONSource | undefined;
    if (matched && selSrc) {
      selSrc.setData({
        type: "FeatureCollection",
        features: [matched],
      });
    } else if (selSrc) {
      // No mapped footprint exists for this destination; do not draw an
      // estimated rectangle that could misrepresent its exact position.
      selSrc.setData({ type: "FeatureCollection", features: [] });
    }
  }, [ready, selectedId, osmCentroids]);

  // ── Destination beacon marker ────────────────────────────────────────────
  useEffect(() => {
    if (!ready || !mapRef.current) return;

    destMarkerRef.current?.remove();
    destMarkerRef.current = null;

    if (!selectedId) return;
    const b = BUILDINGS.find((x) => x.id === selectedId);
    if (!b) return;

    const accent = CATEGORY_META[b.category].color;
    const beaconCoord = osmCentroids.get(b.id) ?? b.coord;

    const el = document.createElement("div");
    el.style.cssText =
      "position:relative;width:64px;height:64px;display:flex;align-items:center;justify-content:center;pointer-events:none;";
    el.innerHTML = `
      <div style="
        position:absolute;inset:0;border-radius:50%;
        background:${accent};opacity:0.18;
        animation:beacon-pulse 2.2s ease-out infinite;
      "></div>
      <div style="
        position:absolute;width:42px;height:42px;border-radius:50%;
        background:${accent};opacity:0.28;
        animation:beacon-pulse 2.2s ease-out infinite 0.55s;
      "></div>
      <div style="
        position:absolute;width:26px;height:26px;border-radius:50%;
        background:${accent};opacity:0.45;
        animation:beacon-pulse 2.2s ease-out infinite 1.1s;
      "></div>
      <div style="
        width:16px;height:16px;border-radius:50%;
        background:${accent};
        border:3px solid #ffffff;
        box-shadow:0 0 18px ${accent},0 0 36px ${accent}66,0 0 60px ${accent}33;
      "></div>
    `;

    destMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat(beaconCoord)
      .addTo(mapRef.current);
  }, [ready, selectedId, osmCentroids]);

  // ── Route polyline update ────────────────────────────────────────────────
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const src = mapRef.current.getSource("route") as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    if (!route || route.length < 2) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    src.setData({
      type: "Feature",
      geometry: { type: "LineString", coordinates: route },
      properties: {},
    });
    if (!follow) {
      const bounds = new maplibregl.LngLatBounds();
      route.forEach((c) => bounds.extend(c));
      mapRef.current.fitBounds(bounds, {
        padding: { top: 120, bottom: 260, left: 60, right: 60 },
        duration: 900,
        maxZoom: MAX_ZOOM - 2,
      });
    }
  }, [ready, route, follow]);

  // ── User location puck (arrow + accuracy ring + heading cone) ───────────
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    if (!userLocation) {
      userMarkerRef.current?.remove();
      accuracyMarkerRef.current?.remove();
      userMarkerRef.current = null;
      accuracyMarkerRef.current = null;
      return;
    }

    const accMeters = userAccuracy ?? 15;
    const isGood = accMeters <= 15;
    const isFair = accMeters <= 35;
    const bgFill = isGood
      ? "rgba(52,211,153,0.18)"
      : isFair
        ? "rgba(79,141,255,0.18)"
        : "rgba(245,158,11,0.22)";
    const borderCol = isGood
      ? "rgba(52,211,153,0.4)"
      : isFair
        ? "rgba(79,141,255,0.4)"
        : "rgba(245,158,11,0.5)";

    if (!accuracyMarkerRef.current) {
      const el = document.createElement("div");
      el.style.pointerEvents = "none";
      el.style.borderRadius = "9999px";
      el.style.background = bgFill;
      el.style.border = `1px solid ${borderCol}`;
      el.style.transition = "background 300ms ease, border-color 300ms ease";
      accuracyMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat(userLocation)
        .addTo(mapRef.current);
    } else {
      accuracyMarkerRef.current.setLngLat(userLocation);
      const accEl = accuracyMarkerRef.current.getElement();
      accEl.style.background = bgFill;
      accEl.style.borderColor = borderCol;
    }
    const accEl = accuracyMarkerRef.current.getElement();
    const metersPerPx =
      (156543.03392 * Math.cos((userLocation[1] * Math.PI) / 180)) /
      Math.pow(2, mapRef.current.getZoom());
    const acc = Math.max(15, Math.min(220, (userAccuracy ?? 15) / metersPerPx));
    accEl.style.width = `${acc}px`;
    accEl.style.height = `${acc}px`;

    if (!userMarkerRef.current) {
      const el = document.createElement("div");
      el.style.position = "relative";
      el.style.width = "34px";
      el.style.height = "34px";
      el.innerHTML = `
        <svg viewBox="0 0 40 40" width="34" height="34" style="filter: drop-shadow(0 0 8px rgba(79,141,255,0.6)); transition: transform 300ms ease;">
          <defs>
            <linearGradient id="cone" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#4f8dff" stop-opacity="0.6"/>
              <stop offset="100%" stop-color="#4f8dff" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path data-role="cone" d="M20 20 L6 4 Q20 -4 34 4 Z" fill="url(#cone)"/>
          <circle cx="20" cy="20" r="9" fill="#4f8dff" stroke="white" stroke-width="3"/>
        </svg>
      `;
      userMarkerRef.current = new maplibregl.Marker({
        element: el,
        anchor: "center",
        rotationAlignment: "map",
      })
        .setLngLat(userLocation)
        .addTo(mapRef.current);
    } else {
      userMarkerRef.current.setLngLat(userLocation);
    }
    userMarkerRef.current.setRotation(userHeading ?? 0);
    const coneEl = userMarkerRef.current
      .getElement()
      .querySelector('[data-role="cone"]') as SVGPathElement | null;
    if (coneEl) coneEl.style.opacity = userHeading == null ? "0" : "1";
  }, [ready, userLocation, userAccuracy, userHeading]);

  // ── Follow mode ─────────────────────────────────────────────────────────
  const handleGesture = useCallback(() => {
    onUserGesture?.();
  }, [onUserGesture]);

  useFollowMode({
    map: mapRef.current,
    coord: userLocation ?? null,
    heading: userHeading ?? null,
    follow,
    routeCoords: route ?? null,
    onUserGesture: handleGesture,
  });

  return (
    <div
      ref={containerRef}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    />
  );
}
