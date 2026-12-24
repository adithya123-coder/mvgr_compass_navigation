# Campus GIS overlays

Drop real GeoJSON files into this folder to activate campus overlays on the map.
Missing files are ignored — the app never invents footprints.

Expected filenames (all optional):

| File                | Geometry               | Notes                                  |
| ------------------- | ---------------------- | -------------------------------------- |
| `boundary.geojson`  | Polygon / MultiPolygon | Campus outer boundary                  |
| `roads.geojson`     | LineString             | Vehicle roads                          |
| `footpaths.geojson` | LineString             | Pedestrian paths                       |
| `buildings.geojson` | Polygon                | Add `height` (m) for 3D extrusion      |
| `parking.geojson`   | Polygon                | Parking lots                           |
| `sports.geojson`    | Polygon                | Grounds, courts                        |
| `gardens.geojson`   | Polygon                | Green areas                            |
| `gates.geojson`     | Point                  | Campus entrances                       |

All coordinates must be `[lng, lat]` in WGS84 (EPSG:4326).

For 3D buildings, each feature's `properties.height` should be a number in
meters. Optional `properties.min_height` allows raised bases.
