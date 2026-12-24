import { useEffect, useRef } from "react";
import type { Map as MLMap } from "maplibre-gl";
import { bearing as turfBearing, point } from "@turf/turf";

interface Options {
  map: MLMap | null;
  coord: [number, number] | null;
  heading: number | null;
  follow: boolean;
  /** Route polyline — used to compute travel direction on follow-start. */
  routeCoords?: [number, number][] | null;
  onUserGesture: () => void;
}

/** Distance helper in meters between two [lng, lat] points. */
function distanceMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Shortest angular difference (-180 to 180). */
function shortestAngleDiff(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

/**
 * Follow-mode camera controller.
 *
 * Eases the map smoothly to the user location and heading with 60° pitch.
 * Uses a deadband threshold so small sensor micro-vibrations don't restart
 * the camera animation continuously.
 */
export function useFollowMode({
  map,
  coord,
  heading,
  follow,
  routeCoords,
  onUserGesture,
}: Options) {
  const wasFollowingRef = useRef(false);
  const lastEasedCoordRef = useRef<[number, number] | null>(null);
  const lastEasedBearingRef = useRef<number | null>(null);

  // Detect user gestures — disables follow mode.
  useEffect(() => {
    if (!map) return;
    const trigger = (e: { originalEvent?: Event }) => {
      if (!e.originalEvent) return; // programmatic moves have no originalEvent
      onUserGesture();
    };
    map.on("dragstart", trigger);
    map.on("rotatestart", trigger);
    map.on("zoomstart", trigger);
    map.on("pitchstart", trigger);
    return () => {
      map.off("dragstart", trigger);
      map.off("rotatestart", trigger);
      map.off("zoomstart", trigger);
      map.off("pitchstart", trigger);
    };
  }, [map, onUserGesture]);

  // Camera update when follow is active.
  useEffect(() => {
    if (!map || !coord) {
      if (!follow) {
        wasFollowingRef.current = false;
        lastEasedCoordRef.current = null;
        lastEasedBearingRef.current = null;
      }
      return;
    }
    if (!follow) {
      wasFollowingRef.current = false;
      lastEasedCoordRef.current = null;
      lastEasedBearingRef.current = null;
      return;
    }

    const isFirstFrame = !wasFollowingRef.current;
    wasFollowingRef.current = true;

    // Determine target bearing:
    // 1. Device compass heading (if available)
    // 2. Fixed direction of first route segment (routeCoords[0] → routeCoords[1])
    // 3. Current map bearing
    let targetBearing: number = map.getBearing();
    if (heading != null) {
      targetBearing = heading;
    } else if (routeCoords && routeCoords.length >= 2) {
      // Use fixed route segment line (point 0 to point 1) — stable & non-fluctuating
      targetBearing = turfBearing(point(routeCoords[0]), point(routeCoords[1]));
    }

    // Deadband check: if not first frame, check if movement / rotation is big enough to warrant easing
    if (!isFirstFrame && lastEasedCoordRef.current && lastEasedBearingRef.current != null) {
      const moveDist = distanceMeters(lastEasedCoordRef.current, coord);
      const angleDiff = Math.abs(shortestAngleDiff(lastEasedBearingRef.current, targetBearing));

      // Skip ease if movement < 1.0m AND angle change < 3.0°
      if (moveDist < 1.0 && angleDiff < 3.0) {
        return;
      }
    }

    lastEasedCoordRef.current = coord;
    lastEasedBearingRef.current = targetBearing;

    if (isFirstFrame) {
      map.jumpTo({
        center: coord,
        bearing: targetBearing,
        pitch: 60,
        zoom: Math.max(map.getZoom(), 18.5),
        padding: {
          top: 0,
          bottom: Math.round(map.getContainer().clientHeight * 0.40),
          left: 0,
          right: 0,
        },
      });
    } else {
      map.easeTo({
        center: coord,
        zoom: Math.max(map.getZoom(), 18.5),
        pitch: 60,
        bearing: targetBearing,
        duration: 450,
        padding: {
          top: 0,
          bottom: Math.round(map.getContainer().clientHeight * 0.40),
          left: 0,
          right: 0,
        },
      });
    }
  }, [map, follow, coord, heading, routeCoords]);
}
