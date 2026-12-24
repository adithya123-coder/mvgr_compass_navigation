# Real-world Coordinate Alignment & Live GPS Tracking — Tasks

- [x] Continuous real-time GPS tracking engine with `watchPosition()` (`maximumAge: 0`)
- [x] Stationary GPS deadband filter to eliminate location jitter when standing still
- [x] Align building coordinates in campus-data.ts with true real-world OpenStreetMap roads & Satellite layers (Boys' Hostel at 18.05883° N, 83.40383° E)
- [x] Process raw device GPS signals natively in useGeolocation.ts (zero translation/offset hacks)
- [x] Removed all mock override banners, location selectors, and manual location inputs
- [x] Dynamic accuracy circle color feedback (emerald / cyan / amber)
- [x] Continuous off-route corridor monitoring & automatic path recalculation
- [x] TypeScript compilation check (0 errors)
