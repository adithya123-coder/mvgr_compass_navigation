import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";
import { CAMPUS_CENTER, CAMPUS_BOUNDS } from "@/lib/campus-data";

export const Route = createFileRoute("/admin/map")({
  head: () => ({ meta: [{ title: "Campus Map · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminMapPage,
});

function AdminMapPage() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (!admin) { navigate({ to: "/admin/login" }); return; }
  }, [admin, navigate]);

  useEffect(() => {
    if (!admin || !mapRef.current) return;
    let map: import("maplibre-gl").Map | null = null;

    import("maplibre-gl").then(({ Map, NavigationControl }) => {
      if (!mapRef.current) return;
      map = new Map({
        container: mapRef.current,
        style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
        center: CAMPUS_CENTER,
        zoom: 16,
        maxBounds: [
          [CAMPUS_BOUNDS[0] - 0.005, CAMPUS_BOUNDS[1] - 0.005],
          [CAMPUS_BOUNDS[2] + 0.005, CAMPUS_BOUNDS[3] + 0.005],
        ],
      });
      map.addControl(new NavigationControl(), "top-right");
      map.on("load", async () => {
        const { loadCampusGis, registerCampusLayers } = await import("@/lib/maps/campus-gis");
        const gis = await loadCampusGis();
        registerCampusLayers(map!, gis);
        setMapLoaded(true);
      });
    });

    return () => { map?.remove(); };
  }, [admin]);

  if (!admin) return null;

  return (
    <AdminLayout title="Manage Campus Map">
      <div style={{ display: "flex", gap: 16, height: "calc(100vh - 120px)" }}>
        {/* Sidebar panel */}
        <div className="adm-card" style={{ width: 260, flexShrink: 0, padding: 16, display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" }}>
          <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700, color: "var(--adm-text)" }}>Map Layers</h3>
          {["Boundary","Roads","Footpaths","Buildings","Parking","Sports","Gates"].map((l) => (
            <label key={l} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: "var(--adm-text)", cursor: "pointer" }}>
              <input type="checkbox" defaultChecked style={{ accentColor: "var(--adm-primary)" }} />
              {l}
            </label>
          ))}
          <div style={{ borderTop: "1px solid var(--adm-border)", paddingTop: 12, marginTop: 4 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "0.9rem", fontWeight: 700, color: "var(--adm-text)" }}>Actions</h3>
            {["Add Building", "Edit Building", "Mark Path Blocked", "Manage Entrances"].map((a) => (
              <button key={a} style={{ display: "block", width: "100%", marginBottom: 8, padding: "8px 12px", borderRadius: 8, background: "var(--adm-active-nav)", border: "1px solid var(--adm-border)", color: "var(--adm-primary)", fontSize: "0.82rem", fontWeight: 500, cursor: "pointer", textAlign: "left" }}>
                {a}
              </button>
            ))}
          </div>
          <div style={{ borderTop: "1px solid var(--adm-border)", paddingTop: 12, marginTop: 4 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "0.9rem", fontWeight: 700, color: "var(--adm-text)" }}>Publish</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {["Save Draft", "Preview", "Publish"].map((s, i) => (
                <button key={s} style={{ padding: "9px 12px", borderRadius: 8, border: "none", background: i === 2 ? "var(--adm-grad)" : "var(--adm-border)", color: i === 2 ? "#fff" : "var(--adm-text)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Map */}
        <div style={{ flex: 1, position: "relative", borderRadius: 16, overflow: "hidden", boxShadow: "var(--adm-shadow-md)" }}>
          {!mapLoaded && (
            <div style={{ position: "absolute", inset: 0, background: "#0f1420", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "0.875rem", zIndex: 10 }}>
              Loading campus map…
            </div>
          )}
          <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
        </div>
      </div>
    </AdminLayout>
  );
}
