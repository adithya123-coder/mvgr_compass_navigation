import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Activity } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/activity")({
  head: () => ({ meta: [{ title: "Activity Logs · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminActivity,
});

function AdminActivity() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  return (
    <AdminLayout title="Activity Logs">
      <div className="adm-card" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--adm-border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "var(--adm-text)" }}>Audit Trail</h3>
          <span className="adm-badge" style={{ background: "rgba(37,99,235,0.10)", color: "var(--adm-primary)" }}>Read-only</span>
        </div>
        <div style={{ padding: 60, textAlign: "center" }}>
          <div style={{ marginBottom: 12, opacity: 0.3 }}><Activity size={36} /></div>
          <p style={{ margin: "0 0 4px", fontWeight: 600, color: "var(--adm-text)" }}>No activity recorded yet</p>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--adm-muted)" }}>
            Admin actions such as logins, building edits, and path changes will be recorded here.
            <br />Activity logs cannot be deleted from this interface.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}
