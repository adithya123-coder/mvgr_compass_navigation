import type { StyleSpecification } from "maplibre-gl";

/**
 * Pure raster map style — OpenStreetMap dark base + Esri satellite toggle.
 * No glyphs/sprite needed since we use raster (not vector) tile sources.
 * 3D building extrusions are added via GeoJSON from Overpass API at runtime.
 */
export const CAMPUS_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: [
        "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
        "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
        "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
      maxzoom: 19,
    },
    satellite: {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Tiles © Esri",
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: "bg",
      type: "background",
      paint: { "background-color": "#060c18" },
    },
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: {
        "raster-saturation": -0.9,
        "raster-contrast": 0.3,
        "raster-brightness-min": 0.02,
        "raster-brightness-max": 0.28,
      },
    },
    {
      id: "satellite",
      type: "raster",
      source: "satellite",
      layout: { visibility: "none" },
      paint: {
        "raster-saturation": 0.1,
        "raster-contrast": 0.15,
        "raster-brightness-min": 0.05,
        "raster-brightness-max": 0.85,
      },
    },
  ],
};
