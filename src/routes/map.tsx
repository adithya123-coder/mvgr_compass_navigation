import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Navigation2,
  X,
  Locate,
  Sparkles,
  Volume2,
  VolumeX,
  AlertTriangle,
  Globe,
} from "lucide-react";
import { CampusMap } from "@/components/CampusMap";
import { BottomNav } from "@/components/BottomNav";
import { BUILDINGS, CATEGORY_META, findBuilding, type Building } from "@/lib/campus-data";
import { formatDistance, formatDuration } from "@/lib/routing";
import { fetchRoute } from "@/lib/maps/routing/osrm";
import type { CampusRoute } from "@/lib/maps/routing/types";
import type { ManeuverModifier } from "@/lib/maps/routing/types";
import { computeProgress } from "@/lib/maps/routing/reroute";
import { useGeolocation } from "@/lib/maps/gps/useGeolocation";
import { useDeviceOrientation } from "@/lib/maps/gps/useDeviceOrientation";
import { useVoiceGuidance, voiceSupported } from "@/lib/maps/voice/useVoiceGuidance";
import { CAMPUS_CENTER, DEFAULT_BEARING } from "@/lib/maps/bounds";
import type { Map as MLMap } from "maplibre-gl";

// ─── Route ────────────────────────────────────────────────────────────────────
export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "Map · Campus Navigator" },
      { name: "description", content: "Live walking navigation on MVGR campus." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    to: typeof s.to === "string" ? s.to : undefined,
  }),
  component: MapPage,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Map ManeuverModifier to a rotation angle for the direction arrow (↑ = 0°). */
function modifierToRotation(mod: ManeuverModifier): number {
  const map: Partial<Record<ManeuverModifier, number>> = {
    straight: 0,
    none: 0,
    slight_right: 35,
    right: 90,
    sharp_right: 140,
    uturn: 180,
    sharp_left: -140,
    left: -90,
    slight_left: -35,
  };
  return map[mod] ?? 0;
}

function formatArrival(etaSeconds: number): string {
  const d = new Date(Date.now() + etaSeconds * 1000);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Rotating direction arrow used in the navigation header. */
function ManeuverArrow({ modifier }: { modifier: ManeuverModifier }) {
  const rot = modifierToRotation(modifier);
  return (
    <div
      style={{ transform: `rotate(${rot}deg)`, transition: "transform 400ms ease" }}
      className="flex h-10 w-10 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 40 40" width="36" height="36" fill="none">
        <circle
          cx="20"
          cy="20"
          r="19"
          fill="rgba(0,212,255,0.15)"
          stroke="#00d4ff"
          strokeWidth="1.5"
        />
        <path
          d="M20 10 L27 24 L20 20 L13 24 Z"
          fill="#00d4ff"
          stroke="#00d4ff"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** Top navigation instruction panel (Google Maps-style header). */
function NavHeader({
  progress,
  route,
  gpsAccuracy,
  gpsQuality,
}: {
  progress: ReturnType<typeof computeProgress> | null;
  route: CampusRoute | null;
  gpsAccuracy: number | null;
  gpsQuality: "good" | "fair" | "low";
}) {
  if (!progress || !route) return null;

  const step = progress.currentStep;
  const next = progress.nextStep;
  const modifier: ManeuverModifier = step?.modifier ?? "straight";

  const rawText = step?.text ?? "Continue";
  const parts = rawText.split(" toward ");
  const primary = parts[0] ?? rawText;
  const secondary = parts[1] ?? (next ? next.text : null);

  const distStr =
    progress.distanceToNextStep > 0 ? formatDistance(progress.distanceToNextStep) : null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40">
      <div
        className="pointer-events-auto mx-3 mt-3 rounded-2xl px-4 py-3"
        style={{
          background: "rgba(8,14,28,0.92)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(0,212,255,0.2)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,212,255,0.05)",
        }}
      >
        <div className="flex items-center gap-3">
          <ManeuverArrow modifier={modifier} />
          <div className="flex-1 min-w-0">
            <div className="text-base font-bold text-white leading-tight truncate">
              {distStr && (
                <span className="text-[#00d4ff] mr-2 text-sm font-semibold">{distStr}</span>
              )}
              {primary}
            </div>
            {secondary && <div className="mt-0.5 truncate text-xs text-white/60">{secondary}</div>}
          </div>
        </div>

        {/* Next maneuver preview */}
        {next && progress.distanceToNextStep < 200 && (
          <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2">
            <span className="text-[10px] text-white/40 uppercase tracking-wider">Then</span>
            <div
              style={{
                transform: `rotate(${modifierToRotation(next.modifier)}deg)`,
                transition: "transform 400ms ease",
                display: "inline-block",
              }}
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="#00d4ff">
                <path d="M12 3 L18 15 L12 12 L6 15 Z" />
              </svg>
            </div>
            <span className="text-xs text-white/60 truncate">{next.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Bottom ETA + distance bar during active navigation. */
function NavBottomBar({
  progress,
  route,
  onExit,
}: {
  progress: ReturnType<typeof computeProgress> | null;
  route: CampusRoute | null;
  onExit: () => void;
}) {
  const etaSec = useMemo(() => {
    if (!progress || !route) return 0;
    const walkSpeed = 1.35; // m/s
    return progress.remainingMeters / walkSpeed;
  }, [progress, route]);

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-40 flex items-center gap-3 px-4 py-4"
      style={{
        background: "rgba(6,10,22,0.96)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* Exit button */}
      <button
        onClick={onExit}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/8 hover:bg-white/15 transition-colors border border-white/10"
        aria-label="Exit navigation"
      >
        <X className="h-5 w-5 text-white" />
      </button>

      {/* ETA info */}
      <div className="flex-1 flex items-center justify-center gap-3">
        {progress && route ? (
          <>
            <div className="text-center">
              <div className="text-lg font-bold text-white leading-none">
                {formatDuration(etaSec)}
              </div>
              <div className="text-[10px] text-white/40 mt-0.5 uppercase tracking-wider">ETA</div>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-lg font-bold text-[#00d4ff] leading-none">
                {formatDistance(progress.remainingMeters)}
              </div>
              <div className="text-[10px] text-white/40 mt-0.5 uppercase tracking-wider">Left</div>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-base font-semibold text-white/80 leading-none">
                {formatArrival(etaSec)}
              </div>
              <div className="text-[10px] text-white/40 mt-0.5 uppercase tracking-wider">
                Arrive
              </div>
            </div>
          </>
        ) : (
          <div className="text-sm text-white/40">Calculating route…</div>
        )}
      </div>

      {/* Navigation arrow */}
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#00d4ff]/15 border border-[#00d4ff]/30">
        <Navigation2 className="h-5 w-5 text-[#00d4ff]" />
      </div>
    </div>
  );
}

/** Rotating compass button — shows current map bearing, click to reset north. */
function CompassButton({ bearing, onClick }: { bearing: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 hover:bg-white/10 transition-colors shadow-lg"
      style={{ background: "rgba(8,14,28,0.88)", backdropFilter: "blur(12px)" }}
      aria-label="Reset compass"
      title="Reset to north"
    >
      <svg viewBox="0 0 32 32" width="28" height="28">
        <g
          style={{
            transform: `rotate(${-bearing}deg)`,
            transformOrigin: "16px 16px",
            transition: "transform 200ms ease",
          }}
        >
          <path d="M16 4 L18.5 16 L16 14 L13.5 16 Z" fill="#ef4444" />
          <path d="M16 28 L18.5 16 L16 18 L13.5 16 Z" fill="rgba(255,255,255,0.5)" />
        </g>
        <circle cx="16" cy="16" r="2" fill="white" />
        <text
          x="16"
          y="2.5"
          textAnchor="middle"
          fontSize="4"
          fill="white"
          fontWeight="bold"
          style={{
            transform: `rotate(${-bearing}deg)`,
            transformOrigin: "16px 16px",
            transition: "transform 200ms ease",
          }}
        >
          N
        </text>
      </svg>
    </button>
  );
}

/** Exit navigation confirmation dialog. */
function ExitConfirmDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pb-6 px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div
        className="relative w-full max-w-sm rounded-3xl p-6"
        style={{ background: "rgba(12,18,36,0.98)", border: "1px solid rgba(255,255,255,0.1)" }}
      >
        <h3 className="text-center text-base font-semibold text-white mb-1">Exit navigation?</h3>
        <p className="text-center text-sm text-white/50 mb-5">
          Your current route will be cleared.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 rounded-2xl bg-white/8 py-3 text-sm font-semibold text-white hover:bg-white/12 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 rounded-2xl bg-red-500/80 py-3 text-sm font-semibold text-white hover:bg-red-500 transition-colors"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  );
}

/** Report issue bottom sheet. */
const REPORT_OPTIONS = [
  "Road blocked",
  "Wrong route",
  "Accident ahead",
  "Construction",
  "Missing road",
  "Other issue",
] as const;

// ─── Report Modal ────────────────────────────────────────────────────────────
function ReportModal({ onClose }: { onClose: () => void }) {
  const [submitted, setSubmitted] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-lg rounded-t-3xl p-5 pb-8"
        style={{ background: "rgba(10,16,30,0.98)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Report an issue</h3>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-white/8">
            <X className="h-4 w-4 text-white/50" />
          </button>
        </div>
        {submitted ? (
          <div className="py-6 text-center text-sm text-white/60">
            Thanks for the report! We'll review it shortly.
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {REPORT_OPTIONS.map((opt) => (
              <button
                key={opt}
                onClick={() => setSubmitted(true)}
                className="rounded-xl bg-white/6 px-3 py-3 text-left text-xs text-white/80 hover:bg-white/12 transition-colors border border-white/8"
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
function MapPage() {
  const navigate = useNavigate();
  const { to } = Route.useSearch();

  const [selected, setSelected] = useState<Building | null>(to ? (findBuilding(to) ?? null) : null);
  const [voice, setVoice] = useState(false);
  const [navigating, setNavigating] = useState(!!to);
  const [follow, setFollow] = useState(false);
  const [route, setRoute] = useState<CampusRoute | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [buildingCoordinates, setBuildingCoordinates] = useState<Map<string, [number, number]>>(
    new Map(),
  );

  // Satellite vs Dark Map toggle state
  const [mapType, setMapType] = useState<"dark" | "satellite">("dark");

  // Overlay states
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showReport, setShowReport] = useState(false);

  // Map bearing for compass display
  const mapInstanceRef = useRef<MLMap | null>(null);
  const [mapBearing, setMapBearing] = useState(DEFAULT_BEARING);

  // Set voice on client mount to avoid SSR/client hydration mismatch
  useEffect(() => {
    setVoice(voiceSupported());
  }, []);

  // Real-time continuous GPS + device orientation
  const gps = useGeolocation();
  const orientation = useDeviceOrientation();

  // Heading priority: device compass → GPS movement → null
  const effectiveHeading: number | null = orientation.heading ?? gps.heading ?? null;

  // 100% Live tracking: origin points directly to the live filtered GPS coordinates.
  // Snaps to CAMPUS_CENTER if GPS has not yet loaded.
  const origin: [number, number] = gps.coord ?? CAMPUS_CENTER;

  // ── Route computation with off-route recalculation ───────────────────────
  const abortRef = useRef<AbortController | null>(null);
  const lastRouteOriginRef = useRef<[number, number] | null>(null);
  const lastRouteTargetRef = useRef<string | null>(null);
  const lastRouteDestinationRef = useRef<[number, number] | null>(null);

  // Search-param → selection + auto-navigate
  useEffect(() => {
    if (to) {
      const b = findBuilding(to);
      if (b) {
        setSelected(b);
        setNavigating(true);
        setFollow(true);
      }
    }
  }, [to]);

  useEffect(() => {
    if (!selected || !origin || !navigating) {
      abortRef.current?.abort();
      abortRef.current = null;
      setRoute(null);
      setRouting(false);
      setRouteError(null);
      lastRouteOriginRef.current = null;
      lastRouteTargetRef.current = null;
      lastRouteDestinationRef.current = null;
      return;
    }
    const destination = buildingCoordinates.get(selected.id) ?? selected.coord;
    const previousDestination = lastRouteDestinationRef.current;
    const destinationMoved =
      !previousDestination ||
      Math.hypot(
        (previousDestination[0] - destination[0]) * 100000,
        (previousDestination[1] - destination[1]) * 100000,
      ) > 2;
    const isNewDestination = lastRouteTargetRef.current !== selected.id || destinationMoved;
    if (isNewDestination) setRoute(null);
    const last = lastRouteOriginRef.current;
    if (last && !isNewDestination) {
      const dx = (last[0] - origin[0]) * 100000;
      const dy = (last[1] - origin[1]) * 100000;
      if (Math.hypot(dx, dy) < 10) return;
    }
    lastRouteTargetRef.current = selected.id;
    lastRouteDestinationRef.current = destination;
    lastRouteOriginRef.current = origin;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRouting(true);
    setRouteError(null);
    fetchRoute(origin, destination, ctrl.signal)
      .then((result) => {
        if (!ctrl.signal.aborted) {
          setRoute(result);
          setRouteError(null);
        }
      })
      .catch((error: unknown) => {
        if (!ctrl.signal.aborted) {
          setRoute(null);
          setRouteError(
            error instanceof Error ? error.message : "Unable to calculate a walking route.",
          );
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setRouting(false);
          if (abortRef.current === ctrl) abortRef.current = null;
        }
      });
  }, [selected, origin, navigating, route, buildingCoordinates]);

  // Route requests are cancelled on actual component teardown. Small GPS
  // coordinate updates do not cancel the active request (the reroute guard
  // above deliberately ignores movement under 10 metres).
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const progress = useMemo(() => {
    if (!route || !origin) return null;
    return computeProgress(route, origin);
  }, [route, origin]);

  // Real-time off-route detector: clears cache to trigger immediate reroute
  useEffect(() => {
    if (progress?.offRoute) {
      lastRouteOriginRef.current = null;
    }
  }, [progress?.offRoute]);

  // Voice guidance
  useVoiceGuidance({
    text: progress?.currentStep
      ? `${progress.currentStep.text}${
          progress.distanceToNextStep ? `. In ${formatDistance(progress.distanceToNextStep)}` : ""
        }`
      : null,
    key: progress?.currentStep?.id ?? null,
    muted: !voice,
  });

  // Request orientation permission when navigation starts (iOS)
  const orientationRequested = useRef(false);
  useEffect(() => {
    if (navigating && !orientationRequested.current) {
      orientationRequested.current = true;
      orientation.requestPermission();
    }
  }, [navigating, orientation]);

  // Map ready handler — track bearing for compass
  const handleMapReady = useCallback((map: MLMap) => {
    mapInstanceRef.current = map;
    setMapBearing(map.getBearing());
    map.on("rotate", () => setMapBearing(map.getBearing()));
  }, []);

  const handleCompassClick = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (Math.abs(map.getBearing()) < 2) {
      setFollow(true);
    } else {
      map.easeTo({ bearing: 0, duration: 500 });
    }
  }, []);

  const exitNavigation = useCallback(() => {
    setNavigating(false);
    setFollow(false);
    setRoute(null);
    setRouteError(null);
    setSelected(null);
    lastRouteOriginRef.current = null;
    lastRouteTargetRef.current = null;
    lastRouteDestinationRef.current = null;
    setShowExitConfirm(false);
  }, []);

  const startNavigation = useCallback(() => {
    setNavigating(true);
    setFollow(true);
    orientation.requestPermission();
  }, [orientation]);

  const showRecenter = !follow && (navigating || !!origin);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#060c18]">
      {/* ── Full-screen Map ─────────────────────────────────────────────── */}
      <CampusMap
        selectedId={selected?.id ?? null}
        route={route?.coordinates ?? null}
        userLocation={origin}
        userAccuracy={gps.accuracy}
        userHeading={effectiveHeading}
        follow={follow && navigating}
        mapType={mapType}
        onBuildingPositionsChange={setBuildingCoordinates}
        onSelect={(b) => {
          setSelected(b);
          setNavigating(false);
          setFollow(false);
        }}
        onUserGesture={() => setFollow(false)}
        onReady={handleMapReady}
      />

      {/* ══════════════════════════════════════════════════════════════════
          NAVIGATION MODE UI
          ══════════════════════════════════════════════════════════════════ */}
      {navigating ? (
        <>
          {/* Show a routing failure clearly instead of suggesting a false straight-line path. */}
          {!routing && routeError && (
            <div className="absolute inset-x-3 top-3 z-40 rounded-2xl border border-amber-400/25 bg-[#1b1720]/95 px-4 py-3 text-xs text-amber-100 shadow-xl">
              {routeError}
            </div>
          )}

          {/* Nav instruction header */}
          <NavHeader
            progress={progress}
            route={route}
            gpsAccuracy={gps.accuracy}
            gpsQuality={gps.accuracyQuality}
          />

          {/* Right-side controls */}
          <div className="absolute right-3 z-30 flex flex-col gap-2.5" style={{ bottom: "96px" }}>
            {/* Satellite / Dark Map Toggle */}
            <button
              onClick={() => setMapType((t) => (t === "dark" ? "satellite" : "dark"))}
              className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors shadow-lg ${
                mapType === "satellite"
                  ? "border-[#00d4ff]/40 text-[#00d4ff] bg-[#00d4ff]/15"
                  : "border-white/10 text-white/80 bg-[rgba(8,14,28,0.88)]"
              }`}
              style={{ backdropFilter: "blur(12px)" }}
              aria-label="Toggle Satellite View"
              title={mapType === "satellite" ? "Switch to Dark Map" : "Switch to Satellite"}
            >
              <Globe className="h-5 w-5" />
            </button>

            {/* Compass */}
            <CompassButton bearing={mapBearing} onClick={handleCompassClick} />

            {/* Search */}
            <button
              onClick={() => navigate({ to: "/search" })}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 hover:bg-white/10 transition-colors shadow-lg"
              style={{ background: "rgba(8,14,28,0.88)", backdropFilter: "blur(12px)" }}
              aria-label="Search"
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </button>

            {/* Voice */}
            <button
              onClick={() => setVoice((v) => !v)}
              className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors shadow-lg ${
                voice ? "border-[#00d4ff]/30 text-[#00d4ff]" : "border-white/10 text-white/40"
              }`}
              style={{ background: "rgba(8,14,28,0.88)", backdropFilter: "blur(12px)" }}
              aria-label={voice ? "Mute voice" : "Enable voice"}
            >
              {voice ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          </div>

          {/* Re-centre button */}
          {showRecenter && (
            <button
              onClick={() => setFollow(true)}
              className="absolute left-3 z-30 flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-white transition-all"
              style={{
                bottom: "96px",
                background: "rgba(8,14,28,0.9)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(0,212,255,0.35)",
                boxShadow: "0 0 16px rgba(0,212,255,0.15)",
              }}
              aria-label="Re-centre"
            >
              <Locate className="h-4 w-4 text-[#00d4ff]" />
              <span>Re-centre</span>
            </button>
          )}

          {/* Report button */}
          <button
            onClick={() => setShowReport(true)}
            className="absolute z-30 flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors border border-amber-500/25 shadow-lg"
            style={{
              bottom: "96px",
              right: "72px",
              background: "rgba(8,14,28,0.88)",
              backdropFilter: "blur(12px)",
            }}
            aria-label="Report"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Report
          </button>

          {/* Bottom ETA bar */}
          <NavBottomBar
            progress={progress}
            route={route ?? (routing ? null : null)}
            onExit={() => setShowExitConfirm(true)}
          />
        </>
      ) : (
        /* ══════════════════════════════════════════════════════════════════
           BROWSE MODE UI
           ══════════════════════════════════════════════════════════════════ */
        <>
          {/* Top search bar */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30 p-3">
            <div className="pointer-events-auto glass mx-auto flex max-w-2xl items-center gap-2 rounded-2xl px-3 py-2">
              <button
                onClick={() => navigate({ to: "/home" })}
                className="rounded-full p-2 hover:bg-white/5"
                aria-label="Back"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigate({ to: "/search" })}
                className="flex-1 rounded-xl bg-white/5 px-3 py-2 text-left text-sm text-muted-foreground hover:bg-white/10"
              >
                Where to?
              </button>
              <button
                onClick={() => navigate({ to: "/assistant" })}
                className="rounded-full bg-brand/20 p-2 text-brand"
                aria-label="Assistant"
              >
                <Sparkles className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Controls (browse mode) */}
          <div className="absolute right-3 z-30 flex flex-col gap-2.5" style={{ bottom: "88px" }}>
            {/* Satellite / Dark Map Toggle */}
            <button
              onClick={() => setMapType((t) => (t === "dark" ? "satellite" : "dark"))}
              className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors shadow-lg ${
                mapType === "satellite"
                  ? "border-[#00d4ff]/40 text-[#00d4ff] bg-[#00d4ff]/15"
                  : "border-white/10 text-white/80 bg-[rgba(8,14,28,0.88)]"
              }`}
              style={{ backdropFilter: "blur(12px)" }}
              aria-label="Toggle Satellite View"
              title={mapType === "satellite" ? "Switch to Dark Map" : "Switch to Satellite"}
            >
              <Globe className="h-5 w-5" />
            </button>

            {/* Compass */}
            <CompassButton bearing={mapBearing} onClick={handleCompassClick} />
          </div>

          {/* Recenter (browse mode) */}
          {showRecenter && (
            <button
              onClick={() => setFollow(true)}
              className="glass absolute bottom-24 left-4 z-30 flex h-12 w-12 items-center justify-center rounded-full text-brand shadow-lg"
              aria-label="Re-centre"
            >
              <Locate className="h-5 w-5" />
            </button>
          )}

          {/* Selected building sheet */}
          {selected && (
            <div className="absolute inset-x-0 bottom-20 z-30 px-3">
              <div className="glass mx-auto max-w-2xl rounded-3xl p-4 shadow-2xl">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl"
                    style={{
                      background: `${CATEGORY_META[selected.category].color}22`,
                      color: CATEGORY_META[selected.category].color,
                    }}
                  >
                    {CATEGORY_META[selected.category].emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-base font-semibold">{selected.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>{CATEGORY_META[selected.category].label}</span>
                      {selected.hours && <span>· {selected.hours}</span>}
                      {selected.occupancy && <OccupancyPill level={selected.occupancy} />}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelected(null);
                    }}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-white/5"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {routing && !route && (
                  <div className="mt-3 rounded-2xl bg-white/5 p-3 text-xs text-muted-foreground">
                    Finding the shortest walking route…
                  </div>
                )}
                {!routing && routeError && (
                  <div className="mt-3 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-100">
                    {routeError} Move closer to a mapped campus path and try again.
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <button
                    onClick={startNavigation}
                    className="brand-gradient flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-brand-foreground"
                  >
                    <Navigation2 className="h-4 w-4" /> Start navigation
                  </button>
                  <button
                    onClick={() => navigate({ to: "/building/$id", params: { id: selected.id } })}
                    className="rounded-2xl bg-white/5 px-4 py-3 text-sm font-semibold"
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>
          )}

          <BottomNav />
        </>
      )}

      {/* ── Overlays ───────────────────────────────────────────────────── */}
      {showExitConfirm && (
        <ExitConfirmDialog onCancel={() => setShowExitConfirm(false)} onConfirm={exitNavigation} />
      )}
      {showReport && <ReportModal onClose={() => setShowReport(false)} />}
    </div>
  );
}

// ─── Occupancy pill (browse mode only) ───────────────────────────────────────
function OccupancyPill({ level }: { level: "low" | "medium" | "high" | "full" }) {
  const meta = {
    low: { c: "oklch(0.75 0.17 155)", label: "Low crowd" },
    medium: { c: "oklch(0.82 0.16 85)", label: "Medium" },
    high: { c: "oklch(0.72 0.2 40)", label: "Busy" },
    full: { c: "oklch(0.65 0.24 22)", label: "Full" },
  }[level];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
      style={{ background: `${meta.c}22`, color: meta.c }}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: meta.c }} />
      {meta.label}
    </span>
  );
}

// Suppress unused import warning
void CAMPUS_CENTER;
