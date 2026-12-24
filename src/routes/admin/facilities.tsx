import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/facilities")({
  head: () => ({ meta: [{ title: "Facilities · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminFacilities,
});

const FACILITY_TYPES = [
  { emoji: "🏧", name: "ATM", location: "Admin Block" },
  { emoji: "🏥", name: "Medical Room", location: "Main Block" },
  { emoji: "📚", name: "Library", location: "Library Block" },
  { emoji: "🏋️", name: "Sports Complex", location: "Sports Ground" },
  { emoji: "🏠", name: "Boys Hostel", location: "North Campus" },
  { emoji: "🏠", name: "Girls Hostel", location: "North Campus" },
  { emoji: "🍽️", name: "Canteen", location: "Main Block" },
  { emoji: "🔒", name: "Security Office", location: "Main Gate" },
  { emoji: "🚗", name: "Parking", location: "South Campus" },
  { emoji: "🚿", name: "Washrooms", location: "All Blocks" },
  { emoji: "💧", name: "Water Points", location: "All Blocks" },
];

const STATUSES = ["Active", "Inactive", "Temporarily Closed", "Maintenance"] as const;
type Status = typeof STATUSES[number];

const STATUS_COLORS: Record<Status, { bg: string; color: string }> = {
  Active: { bg: "rgba(16,185,129,0.12)", color: "#10B981" },
  Inactive: { bg: "rgba(100,116,139,0.10)", color: "#64748B" },
  "Temporarily Closed": { bg: "rgba(245,158,11,0.12)", color: "#F59E0B" },
  Maintenance: { bg: "rgba(239,68,68,0.12)", color: "#EF4444" },
};

function AdminFacilities() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  return (
    <AdminLayout title="Update Facilities">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
        {FACILITY_TYPES.map((f) => (
          <div key={f.name} className="adm-card" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div style={{ fontSize: "1.75rem" }}>{f.emoji}</div>
              <div>
                <div style={{ fontWeight: 700, color: "var(--adm-text)", fontSize: "0.95rem" }}>{f.name}</div>
                <div style={{ fontSize: "0.78rem", color: "var(--adm-muted)" }}>{f.location}</div>
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--adm-muted)", display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.05em" }}>Status</label>
              <select
                defaultValue="Active"
                className="adm-input"
                style={{ paddingTop: 8, paddingBottom: 8, paddingLeft: 10, paddingRight: 10, fontSize: "0.82rem" }}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="adm-btn-primary" style={{ flex: 1, padding: "8px", fontSize: "0.78rem" }}>Save</button>
              <button className="adm-btn-ghost" style={{ flex: 1, padding: "8px", fontSize: "0.78rem" }}>Details</button>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
