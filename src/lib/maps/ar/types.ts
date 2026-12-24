/**
 * AR navigation integration surface. Requires camera calibration data per
 * campus that we don't have yet — this file defines the contract so an
 * implementation (WebXR, 8th Wall, custom marker-based) can plug in later.
 */

export interface ArSession {
  start(): Promise<void>;
  stop(): void;
  isActive(): boolean;
}

export interface ArNavigationTarget {
  buildingId: string;
  destinationCoord: [number, number];
}

export function isArSupported(): boolean {
  if (typeof navigator === "undefined") return false;
  // @ts-expect-error xr is experimental
  const xr = navigator.xr;
  return typeof xr?.isSessionSupported === "function";
}
