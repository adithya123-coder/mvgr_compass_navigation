import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Users, Search } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/users")({
  head: () => ({ meta: [{ title: "Users · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminUsers,
});

function AdminUsers() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  return (
    <AdminLayout title="User Management">
      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--adm-muted)" }} />
          <input placeholder="Search users…" className="adm-input" style={{ paddingLeft: 36, paddingTop: 10, paddingBottom: 10, paddingRight: 14 }} />
        </div>
      </div>

      <div className="adm-card" style={{ padding: 60, textAlign: "center" }}>
        <div style={{ marginBottom: 12, opacity: 0.3 }}><Users size={36} /></div>
        <p style={{ margin: "0 0 4px", fontWeight: 600, color: "var(--adm-text)" }}>No registered users yet</p>
        <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--adm-muted)" }}>
          Registered student accounts will appear here once the authentication backend is connected.
          <br />Passwords and auth tokens are never displayed.
        </p>
      </div>
    </AdminLayout>
  );
}
