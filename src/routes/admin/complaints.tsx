import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MessageSquare, Search, Filter } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/complaints")({
  head: () => ({ meta: [{ title: "Complaints · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminComplaints,
});

function AdminComplaints() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("All");
  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  const statuses = ["All", "New", "Under Review", "In Progress", "Resolved", "Rejected"];

  return (
    <AdminLayout title="Complaints">
      {/* Filter bar */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--adm-muted)" }} />
          <input placeholder="Search complaints…" className="adm-input" style={{ paddingLeft: 36, paddingTop: 10, paddingBottom: 10, paddingRight: 14 }} />
        </div>
        <button className="adm-btn-ghost" style={{ padding: "10px 16px", display: "flex", alignItems: "center", gap: 6, fontSize: "0.875rem" }}>
          <Filter size={14} /> Priority
        </button>
      </div>

      {/* Status tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            style={{
              padding: "6px 12px", borderRadius: 8, fontSize: "0.78rem", fontWeight: 600, border: "1.5px solid",
              borderColor: filter === s ? "var(--adm-primary)" : "var(--adm-border)",
              background: filter === s ? "var(--adm-active-nav)" : "transparent",
              color: filter === s ? "var(--adm-primary)" : "var(--adm-muted)",
              cursor: "pointer",
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Empty state */}
      <div className="adm-card" style={{ padding: 60, textAlign: "center" }}>
        <div style={{ marginBottom: 12, opacity: 0.3 }}><MessageSquare size={36} /></div>
        <p style={{ margin: "0 0 4px", fontWeight: 600, color: "var(--adm-text)" }}>No complaints yet</p>
        <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--adm-muted)" }}>
          Complaints submitted by users will appear here.
        </p>
      </div>
    </AdminLayout>
  );
}
