# Production-ready MVGR Navigator Map

Goal: replace the current single-file map with a modular MapLibre-based navigation stack, wired into the existing UI (Home, Map, Search, Assistant, Emergency, Building details). No visual redesign — same tokens, glass panels, bottom nav, floating controls.

## Honest scope notes (read first)

Some items in the brief need real data or external services I don't have. I'll build the code architecture and interfaces for them, but not fake the data:

- **Campus GeoJSON** (boundary, roads, footpaths, buildings, parking, gates): I'll add a typed loader (`src/lib/maps/campus-gis.ts`) that reads `public/gis/*.geojson`. If a file is missing, the layer is skipped silently. I'll ship a minimal boundary polygon derived from existing `CAMPUS_BOUNDS`, plus a `README` for dropping real files in. I will not invent building footprints.
- **3D buildings**: OSM raster tiles don't carry building heights. I'll add an optional `buildings-3d` fill-extrusion layer that activates only when a `buildings.geojson` with `height` props is provided. Otherwise it stays off — no fake extrusions.
- **Routing (OSRM/GraphHopper)**: public OSRM works for outdoor walking. I'll add `src/lib/maps/routing/osrm.ts` calling `https://router.project-osrm.org/route/v1/foot/...` with a local straight-line fallback if the request fails or the user is offline. Rerouting triggers when the user drifts >25m from the polyline.
- **Indoor navigation, AR, wheelchair routing**: I'll define the interfaces and service stubs (`src/lib/maps/indoor/*`, `src/lib/maps/ar/*`) so real data plugs in later. UI buttons that don't yet have data will show a small "coming soon — needs floor plan data" note rather than fake indoor maps. The existing AR/indoor buttons currently don't exist in the UI, so I won't add new UI for them.
- **Voice, compass, follow, search, assistant navigation**: fully working, no stubs.

## New module layout

```text
src/lib/maps/
  style.ts              # OSM raster style (moved from CampusMap)
  campus-gis.ts         # GeoJSON loader + layer registration
  layers.ts             # boundary / roads / paths / buildings / parking layers
  bounds.ts             # camera bounds, zoom clamps, fit helpers
  gps/
    useGeolocation.ts   # watchPosition hook with accuracy + heading
    useFollowMode.ts    # follow/rotate/tilt, auto-disable on user pan
  routing/
    types.ts            # Route, RouteStep, Instruction
    osrm.ts             # OSRM foot profile + fallback
    instructions.ts     # turn-hint generation from steps
    reroute.ts          # off-route detection
  voice/
    useVoiceGuidance.ts # speak/mute/volume, Web Speech API
  search/
    index.ts            # fuzzy search over BUILDINGS + rooms/depts
  indoor/
    types.ts            # Floor, Room, Poi interfaces
    loader.ts           # stub loader for future floor plans
  ar/
    types.ts            # AR session interface (stub)
public/gis/
  README.md             # how to drop real GeoJSON files in
  boundary.geojson      # minimal polygon from CAMPUS_BOUNDS
```

## Components

- `src/components/CampusMap.tsx` — thinned to a shell that composes hooks/layers. Same props surface (`selectedId`, `route`, `userLocation`, `onSelect`) so `map.tsx` doesn't churn. Adds:
  - user puck: arrow + accuracy circle + heading cone (SVG marker, not fake CSS)
  - compass control (MapLibre `NavigationControl` styled to match glass theme)
  - `follow` prop + `onUserGesture` callback for auto-disable
- `src/components/map/RecenterButton.tsx`, `CompassButton.tsx`, `ResumeNavigationButton.tsx` — extracted from `map.tsx`, reuse existing glass classes.

## Route wiring (existing UI, no redesign)

- **`/map`**: swap inline `computeRoute` for `routing/osrm.ts`; existing bottom sheet, voice toggle, start/end buttons stay identical. Adds off-route reroute + "Resume navigation" pill when user pans away during follow.
- **`/search`**: point search input at `maps/search/index.ts` (already fuzzy over `BUILDINGS`; extend with department/room aliases from `campus-data.ts`). Existing UI unchanged.
- **`/assistant`**: keep `askAssistant` server fn; on `NAVIGATE:{buildingId}` continue to `navigate({to:'/map', search:{to:id}})`. Also fix the current invalid model id `openai/gpt-5.5` → `google/gemini-2.5-flash` (default per Lovable AI).
- **`/emergency`, `/building/$id`, `/`**: untouched except that "Navigate" buttons already route to `/map?to=…` — will work with the new engine automatically.

## GPS + follow behavior

- `useGeolocation` — `watchPosition`, high accuracy, exposes `{coord, accuracy, heading, speed}`. Snaps to campus if outside bounds (preserves current demo behavior).
- `useFollowMode(map, user)` — when active: `easeTo` with pitch 55, bearing = heading, center offset so user sits in lower third. Listens to `dragstart`/`rotatestart`/`zoomstart` from a user gesture → sets `follow=false`, surfaces "Resume navigation".

## Routing + turn-by-turn

- OSRM `foot` profile, `steps=true`, `geometries=geojson`.
- `instructions.ts` maps OSRM maneuver `{type,modifier}` → `Walk straight | Turn left | Slight right | Destination ahead | …`.
- Current step chosen by nearest-point on the route to user location; distance-to-next-step computed with turf.
- Existing bottom sheet's turn line renders `currentInstruction.text` + `formatDistance(remaining)`.

## Voice

- `useVoiceGuidance({muted, volume})` speaks whenever `currentInstruction.id` changes. Falls back to no-op if `speechSynthesis` missing. Existing mute toggle in the sheet is wired to it; volume kept internal (default 1.0) since there's no existing slider and the brief says don't add UI.

## Camera bounds & zoom

- `bounds.ts` exports `CAMPUS_MAX_BOUNDS`, `MIN_ZOOM=17`, `DEFAULT_ZOOM=18.5`, `MAX_ZOOM=22`. Applied on map init and via `map.setMaxBounds`. Existing `CAMPUS_BOUNDS` is reused as the source of truth.

## What I will NOT do

- No new pages, no new bottom-nav items, no new colors/fonts/cards.
- No fake building footprints, no invented indoor floor plans, no AR mock UI.
- No swap of tile provider away from OSM raster (vector tiles need an API key; brief says OSM-compatible, raster OSM qualifies and keeps zero-config).

## Verification

- `bun run build` clean.
- Playwright: load `/map?to=library`, confirm route polyline renders, follow button toggles, compass resets bearing, search returns "AI Lab" → opens destination sheet.

Ready to implement on approval.
