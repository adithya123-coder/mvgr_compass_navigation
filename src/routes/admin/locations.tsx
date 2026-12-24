import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Search, Filter } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";
import { BUILDINGS, CATEGORY_META } from "@/lib/campus-data";

export const Route = createFileRoute("/admin/locations")({
  head: () => ({ meta: [{ title: "Locations · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminLocations,
});

function AdminLocations() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  const filtered = BUILDINGS.filter((b) =>
    b.name.toLowerCase().includes(query.toLowerCase()) ||
    b.category.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <AdminLayout title="Edit Locations">
      {/* Toolbar */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--adm-muted)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search locations…"
            className="adm-input"
            style={{ paddingLeft: 36, paddingTop: 10, paddingBottom: 10, paddingRight: 14 }}
          />
        </div>
        <button className="adm-btn-ghost" style={{ padding: "10px 16px", display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}>
          <Filter size={14} /> Filter
        </button>
        <button className="adm-btn-primary" style={{ padding: "10px 16px", display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}>
          <Plus size={14} /> Add Location
        </button>
      </div>

      {/* Table */}
      <div className="adm-card" style={{ overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--adm-border)", background: "var(--adm-surface-2)" }}>
                {["Name", "Category", "Floors", "Accessible", "Status", "Actions"].map((h) => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "var(--adm-muted)", fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((b, i) => {
                const meta = CATEGORY_META[b.category];
                return (
                  <tr key={b.id} style={{ borderBottom: i < filtered.length - 1 ? "1px solid var(--adm-border)" : "none" }}>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: "1.1rem" }}>{meta.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 600, color: "var(--adm-text)" }}>{b.name}</div>
                          {b.short && <div style={{ fontSize: "0.75rem", color: "var(--adm-muted)" }}>{b.short}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span className="adm-badge" style={{ background: `${meta.color}18`, color: meta.color }}>{meta.label}</span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--adm-muted)" }}>{b.floors ?? "—"}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <span className="adm-badge" style={{ background: b.accessible ? "rgba(16,185,129,0.12)" : "rgba(100,116,139,0.10)", color: b.accessible ? "var(--adm-success)" : "var(--adm-muted)" }}>
                        {b.accessible ? "Yes" : "—"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span className="adm-badge" style={{ background: "rgba(16,185,129,0.12)", color: "var(--adm-success)" }}>Published</span>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button style={{ fontSize: "0.78rem", color: "var(--adm-primary)", background: "none", border: "none", cursor: "pointer", fontWeight: 500 }}>Edit</button>
                        <button style={{ fontSize: "0.78rem", color: "var(--adm-muted)", background: "none", border: "none", cursor: "pointer" }}>View</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "var(--adm-muted)" }}>No locations found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
