# MVGR Campus Compass – routing and mobile-map corrections

This update focuses on walking routes between campus buildings and the placement of the 3D building layer on phone-sized screens.

## What changed

### Walking routes

- The external walking router now uses the OpenStreetMap/FOSSGIS pedestrian routing service (`routed-foot`) rather than relying on the generic OSRM demo endpoint with an unsupported `foot` profile path.
- When the router returns alternatives, the app selects the candidate with the shortest distance (duration is used as a tie-breaker).
- If the hosted walking router is unavailable, the app builds a graph from mapped campus footways, paths, pedestrian areas, steps and walkable campus roads, then runs Dijkstra shortest-path search over that graph.
- Route endpoints are snapped to nearby mapped paths (maximum 45 m). The fallback does not add a straight segment through the destination building. If neither routing source can provide a path, the app shows an error instead of pretending that a straight line is a walkable route.
- Fixed a route-request cancellation race: routine GPS updates under 10 m no longer abort a route request that is already running.

### Building coordinates and 3D alignment

- Overpass requests now send the query as a correctly form-encoded `data` field and retry a secondary Overpass instance.
- Known building footprints are matched by exact OSM element ID and type. OSM multipolygon outer rings are stitched before they are rendered; incomplete rings are discarded.
- Building labels, selected-building geometry and route destinations use the same centroid calculated from the mapped OSM footprint.
- Removed synthetic rectangular 3D footprints. Only verified OSM building polygons are extruded. A building without a verified polygon may not appear as a 3D block until its OSM footprint is mapped; this is intentional and avoids displaying a block at a false position.
- The EEE anchor was recalibrated from the midpoint of the published south-side and north-east-corner EEE geotags. The Civil anchor was moved using the published north-east-corner geotag as a reference; it is still an estimated anchor, not a surveyed building centroid.
- The open-air auditorium and main gate are treated as outdoor landmarks, not solid 3D buildings.
- On mobile, the map uses a lower camera pitch and observes element size, browser visual-viewport changes and device orientation changes. The map is resized when the viewport changes so the canvas and overlays remain in sync.

## Verification performed in this workspace

- `npx tsc --noEmit` — passed.
- ESLint on all modified TypeScript/TSX files — passed.
- Independent campus walking-route sanity check for EEE → CSE — 228 m, approximately 2 min 48 sec.
- Production build — not completed in this workspace. The supplied `node_modules` contains a Windows-only Rolldown native binding, while this workspace is Linux, and network access is unavailable to reinstall the Linux package. This is an environment limitation, not a successful build claim.
- Live browser testing on a physical phone and live Overpass/router requests could not be completed in this workspace. Please verify those against the deployed site after dependencies are installed.

## Run locally (Windows PowerShell)

From the project folder:

```powershell
npm ci
Copy-Item .env.example .env
```

Fill the required values in `.env` (do not commit or share it), then run:

```powershell
npm run lint
npx tsc --noEmit
npm run build
npm run dev -- --host 0.0.0.0
```

Open the printed local URL on the computer. To test on a phone connected to the same Wi-Fi, open the computer's LAN IP and the Vite port shown in the terminal. Check several routes in both directions, including EEE ↔ CSE, Mechanical ↔ Civil, and Admin ↔ Library. Confirm that the path follows mapped campus walkways and that the 3D blocks remain fixed to their ground footprints while rotating the phone and changing zoom.

## Accuracy note

The app can only place a 3D block precisely where a building footprint exists in OpenStreetMap. EEE and Civil currently use geotag-derived reference points for matching, and Civil's point is approximate. If either OSM outline is missing or the reference point falls outside it, that block is deliberately omitted from the extrusion layer rather than drawn at an unverified location. For survey-grade placement, add a verified OSM way/relation ID or surveyed building polygon for those blocks.

## 3D building loading performance update (2026-12-24)

- Existing verified OSM building footprints are now cached in browser local storage and rendered immediately on later visits while a background refresh runs.
- The Overpass request now asks for known OSM way/relation IDs directly and uses small-radius lookups only for buildings without an exact OSM ID, rather than downloading every building in the full campus bounding box.
- The two Overpass instances are queried concurrently; the first valid response is used, with a 12-second per-instance timeout.
- Optional campus GIS overlays no longer block map readiness or the building-footprint request.
- No routing modules, route calculations, route selection, or route geometry were changed.

Validation: TypeScript check and ESLint for `src/components/CampusMap.tsx` passed. Production build remains unverified in this Linux workspace because the uploaded `node_modules` is missing the platform-specific Rolldown native binding. First-load timing still depends on Overpass network availability; subsequent loads should use the verified local cache.
