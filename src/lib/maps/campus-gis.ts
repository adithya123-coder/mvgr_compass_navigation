import type { Map as MLMap } from "maplibre-gl";
import type {
  Feature,
  FeatureCollection,
  Geometry,
  GeoJsonProperties,
} from "geojson";

/**
 * Loader for optional campus GIS overlays. Drop real GeoJSON into
 * /public/gis/ to activate a layer; missing files are ignored silently.
 * See /public/gis/README.md for the schema each file should follow.
 */

export type CampusLayerId =
  | "boundary"
  | "roads"
  | "footpaths"
  | "buildings"
  | "parking"
  | "sports"
  | "gardens"
  | "gates";

const LAYER_FILES: Record<CampusLayerId, string> = {
  boundary: "/gis/boundary.geojson",
  roads: "/gis/roads.geojson",
  footpaths: "/gis/footpaths.geojson",
  buildings: "/gis/buildings.geojson",
  parking: "/gis/parking.geojson",
  sports: "/gis/sports.geojson",
  gardens: "/gis/gardens.geojson",
  gates: "/gis/gates.geojson",
};

async function fetchLayer(
  path: string,
): Promise<FeatureCollection<Geometry, GeoJsonProperties> | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("json") && !contentType.includes("geo+json"))
      return null;
    const data = (await res.json()) as FeatureCollection;
    if (data?.type !== "FeatureCollection") return null;
    return data;
  } catch {
    return null;
  }
}

export async function loadCampusGis(): Promise<
  Partial<Record<CampusLayerId, FeatureCollection>>
> {
  const entries = await Promise.all(
    (Object.entries(LAYER_FILES) as [CampusLayerId, string][]).map(
      async ([id, path]) => [id, await fetchLayer(path)] as const,
    ),
  );
  const out: Partial<Record<CampusLayerId, FeatureCollection>> = {};
  for (const [id, fc] of entries) if (fc) out[id] = fc;
  return out;
}

/**
 * Register loaded GeoJSON as sources + layers on a MapLibre map.
 * Safe to call after `map.on('load')`. Missing layers are skipped.
 */
export function registerCampusLayers(
  map: MLMap,
  data: Partial<Record<CampusLayerId, FeatureCollection>>,
) {
  const add = (id: CampusLayerId, fc: FeatureCollection) => {
    const srcId = `gis-${id}`;
    if (!map.getSource(srcId)) map.addSource(srcId, { type: "geojson", data: fc });
  };

  if (data.boundary) {
    add("boundary", data.boundary);
    map.addLayer({
      id: "gis-boundary-fill",
      type: "fill",
      source: "gis-boundary",
      paint: {
        "fill-color": "#4f8dff",
        "fill-opacity": 0.05,
      },
    });
    map.addLayer({
      id: "gis-boundary-line",
      type: "line",
      source: "gis-boundary",
      paint: {
        "line-color": "#4f8dff",
        "line-width": 2,
        "line-opacity": 0.55,
        "line-dasharray": [2, 2],
      },
    });
  }

  if (data.roads) {
    add("roads", data.roads);
    map.addLayer({
      id: "gis-roads",
      type: "line",
      source: "gis-roads",
      paint: {
        "line-color": "#7c8aa3",
        "line-width": 4,
        "line-opacity": 0.55,
      },
      layout: { "line-cap": "round", "line-join": "round" },
    });
  }

  if (data.footpaths) {
    add("footpaths", data.footpaths);
    map.addLayer({
      id: "gis-footpaths",
      type: "line",
      source: "gis-footpaths",
      paint: {
        "line-color": "#c8d3e6",
        "line-width": 2,
        "line-opacity": 0.5,
        "line-dasharray": [1.5, 1.5],
      },
    });
  }

  if (data.parking) {
    add("parking", data.parking);
    map.addLayer({
      id: "gis-parking",
      type: "fill",
      source: "gis-parking",
      paint: { "fill-color": "#64748b", "fill-opacity": 0.25 },
    });
  }

  if (data.sports) {
    add("sports", data.sports);
    map.addLayer({
      id: "gis-sports",
      type: "fill",
      source: "gis-sports",
      paint: { "fill-color": "#22c55e", "fill-opacity": 0.18 },
    });
  }

  if (data.gardens) {
    add("gardens", data.gardens);
    map.addLayer({
      id: "gis-gardens",
      type: "fill",
      source: "gis-gardens",
      paint: { "fill-color": "#16a34a", "fill-opacity": 0.15 },
    });
  }

  if (data.buildings) {
    add("buildings", data.buildings);
    map.addLayer({
      id: "gis-buildings-fill",
      type: "fill",
      source: "gis-buildings",
      paint: {
        "fill-color": "#1a2436",
        "fill-opacity": 0.85,
        "fill-outline-color": "#3a4a66",
      },
    });
    // 3D extrusion activates only if features carry a numeric `height` prop.
    const anyWithHeight = (data.buildings.features as Feature[]).some(
      (f) => typeof f.properties?.height === "number",
    );
    if (anyWithHeight) {
      map.addLayer({
        id: "gis-buildings-3d",
        type: "fill-extrusion",
        source: "gis-buildings",
        filter: ["has", "height"],
        paint: {
          "fill-extrusion-color": "#243149",
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-base": ["coalesce", ["get", "min_height"], 0],
          "fill-extrusion-opacity": 0.9,
        },
      });
    }
  }

  if (data.gates) {
    add("gates", data.gates);
    map.addLayer({
      id: "gis-gates",
      type: "circle",
      source: "gis-gates",
      paint: {
        "circle-radius": 5,
        "circle-color": "#06b6d4",
        "circle-stroke-color": "#0f1420",
        "circle-stroke-width": 2,
      },
    });
  }
}
