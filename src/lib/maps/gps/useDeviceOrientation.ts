import { useCallback, useEffect, useRef, useState } from "react";

export interface DeviceOrientationState {
  /**
   * True-north compass heading in degrees (0 = North, 90 = East, 180 = South, 270 = West).
   * Null when unavailable (no sensor, permission denied, or not yet received).
   */
  heading: number | null;
  supported: boolean;
  permission: "unknown" | "granted" | "denied";
}

/**
 * Subscribes to the DeviceOrientation API for real compass heading.
 *
 * Priority order for heading extraction:
 *   1. webkitCompassHeading (iOS Safari — always true north, clockwise)
 *   2. deviceorientationabsolute event alpha (Android with magnetometer)
 *   3. deviceorientation event alpha (non-absolute, best-effort)
 *
 * iOS 13+ requires an explicit user-gesture call to requestPermission().
 * Android subscribes automatically — no permission needed.
 */
export function useDeviceOrientation(): DeviceOrientationState & {
  requestPermission: () => Promise<void>;
} {
  const [state, setState] = useState<DeviceOrientationState>({
    heading: null,
    supported:
      typeof window !== "undefined" && "DeviceOrientationEvent" in window,
    permission: "unknown",
  });

  // Keep a ref to the cleanup function so we can unsubscribe on unmount.
  const cleanupRef = useRef<(() => void) | null>(null);

  // Normalise a raw event into a compass heading.
  const handleEvent = useCallback((e: DeviceOrientationEvent) => {
    const ios = (e as unknown as { webkitCompassHeading?: number })
      .webkitCompassHeading;

    let h: number | null = null;

    if (ios != null && Number.isFinite(ios) && ios >= 0 && ios <= 360) {
      // iOS: webkitCompassHeading is already true-north clockwise in degrees.
      h = ios;
    } else if (e.alpha != null && Number.isFinite(e.alpha)) {
      // Android absolute / relative: alpha is counterclockwise from arbitrary
      // north; flip to clockwise to get a compass heading.
      h = (360 - e.alpha) % 360;
    }

    if (h != null) {
      setState((s) => ({ ...s, heading: h, supported: true, permission: "granted" }));
    }
  }, []);

  const doSubscribe = useCallback(() => {
    if (typeof window === "undefined") return;

    const opts = true; // useCapture — fires before any bubbling handlers
    // Prefer absolute orientation events; fall back to relative if unavailable.
    window.addEventListener(
      "deviceorientationabsolute" as "deviceorientation",
      handleEvent,
      opts,
    );
    window.addEventListener("deviceorientation", handleEvent, opts);

    setState((s) => ({ ...s, permission: "granted" }));

    cleanupRef.current = () => {
      window.removeEventListener(
        "deviceorientationabsolute" as "deviceorientation",
        handleEvent,
        opts,
      );
      window.removeEventListener("deviceorientation", handleEvent, opts);
    };
  }, [handleEvent]);

  /** Must be called on a user gesture (e.g., button tap) on iOS 13+. */
  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined") return;

    const DOE = (window.DeviceOrientationEvent ?? {}) as unknown as {
      requestPermission?: () => Promise<string>;
    };

    if (typeof DOE.requestPermission === "function") {
      // iOS 13+ path — needs explicit user gesture.
      try {
        const result = await DOE.requestPermission();
        if (result === "granted") {
          doSubscribe();
        } else {
          setState((s) => ({ ...s, permission: "denied" }));
        }
      } catch {
        setState((s) => ({ ...s, permission: "denied" }));
      }
    } else {
      // Android / Chrome / Firefox — no runtime permission required.
      doSubscribe();
    }
  }, [doSubscribe]);

  useEffect(() => {
    // Auto-subscribe on platforms that don't require explicit permission.
    if (typeof window === "undefined") return;
    const DOE = (window.DeviceOrientationEvent ?? {}) as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (typeof DOE.requestPermission !== "function") {
      doSubscribe();
    }

    return () => {
      cleanupRef.current?.();
    };
  }, [doSubscribe]);

  return { ...state, requestPermission };
}
