import { useEffect, useRef, useState } from "react";
import { CAMPUS_BOUNDS, CAMPUS_CENTER } from "@/lib/campus-data";

export type AccuracyQuality = "good" | "fair" | "low";

export interface GeoState {
  coord: [number, number] | null;
  rawCoord: [number, number] | null;
  accuracy: number | null;
  accuracyQuality: AccuracyQuality;
  heading: number | null;
  speed: number | null;
  timestamp: number | null;
  status: "idle" | "prompting" | "granted" | "denied" | "unavailable";
}

/** Distance helper in meters between two [lng, lat] points (Haversine formula). */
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

function getAccuracyQuality(acc: number | null): AccuracyQuality {
  if (acc == null) return "fair";
  if (acc <= 15) return "good";
  if (acc <= 35) return "fair";
  return "low";
}

/**
 * Continuous Real-Time Geolocation System with Low-Pass Position Smoothing.
 *
 * Consumes navigator.geolocation.watchPosition with high accuracy.
 * Uses Exponential Moving Average (EMA) and stationary deadband filter.
 * Works natively on real-world college coordinates.
 */
export function useGeolocation(): GeoState {
  const [state, setState] = useState<GeoState>({
    coord: null,
    rawCoord: null,
    accuracy: null,
    accuracyQuality: "good",
    heading: null,
    speed: null,
    timestamp: null,
    status: "idle",
  });

  const lastSmoothedCoordRef = useRef<[number, number] | null>(null);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setState((s) => ({ ...s, status: "unavailable" }));
      return;
    }
    setState((s) => ({ ...s, status: "prompting" }));

    // 500 m padded boundary buffer so users near campus perimeter are trusted
    const PAD = 0.005;
    const paddedBounds: [number, number, number, number] = [
      CAMPUS_BOUNDS[0] - PAD,
      CAMPUS_BOUNDS[1] - PAD,
      CAMPUS_BOUNDS[2] + PAD,
      CAMPUS_BOUNDS[3] + PAD,
    ];
    const [w, s, e, n] = paddedBounds;

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const raw: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        const acc = pos.coords.accuracy ?? null;
        const spd = pos.coords.speed ?? null;
        const hdg = Number.isFinite(pos.coords.heading) ? pos.coords.heading : null;
        const ts = pos.timestamp;

        const inBounds = raw[0] >= w && raw[0] <= e && raw[1] >= s && raw[1] <= n;
        const targetCoord: [number, number] = inBounds ? raw : CAMPUS_CENTER;

        const prev = lastSmoothedCoordRef.current;
        let finalCoord = targetCoord;

        if (prev) {
          const dist = distanceMeters(prev, targetCoord);

          if (dist > 120) {
            // Outlier GPS glitch / teleport → snap immediately
            finalCoord = targetCoord;
          } else if (dist < 0.6 && (spd == null || spd < 0.3)) {
            // Truly stationary (< 0.6m drift) → lock in place
            finalCoord = prev;
          } else {
            // Smooth blending factor (EMA)
            const alpha = acc != null && acc <= 12 ? 0.65 : 0.45;
            finalCoord = [
              prev[0] + alpha * (targetCoord[0] - prev[0]),
              prev[1] + alpha * (targetCoord[1] - prev[1]),
            ];
          }
        }

        lastSmoothedCoordRef.current = finalCoord;

        setState({
          coord: finalCoord,
          rawCoord: raw,
          accuracy: acc,
          accuracyQuality: getAccuracyQuality(acc),
          heading: hdg,
          speed: spd,
          timestamp: ts,
          status: "granted",
        });
      },
      (err) => {
        setState((prev) => ({
          ...prev,
          coord: prev.coord ?? CAMPUS_CENTER,
          accuracy: null,
          accuracyQuality: "low",
          heading: null,
          speed: null,
          timestamp: Date.now(),
          status: err.code === err.PERMISSION_DENIED ? "denied" : "unavailable",
        }));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 },
    );

    return () => navigator.geolocation.clearWatch(id);
  }, []);

  return state;
}
