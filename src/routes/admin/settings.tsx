import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Shield, User, Settings, Bell, Accessibility, Palette, Server } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";
import { logoutAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "Settings · Campus Navigator Admin" }] }),
  loader: async () => ({ admin: await getCurrentAdmin() }),
  component: AdminSettings,
});

function AdminSettings() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();
  useEffect(() => { if (!admin) navigate({ to: "/admin/login" }); }, [admin, navigate]);
  if (!admin) return null;

  async function handleSignOutAll() {
    await logoutAdmin();
    navigate({ to: "/admin/login" });
  }

  const sections = [
    {
      icon: <User size={18} />,
      title: "Admin Profile",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Row label="Email" value={admin.email} />
          <Row label="Role" value="Master Administrator" />
          <Row label="Account Type" value="System-configured (not editable)" />
        </div>
      ),
    },
    {
      icon: <Shield size={18} />,
      title: "Security",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Row label="Session Status" value="Active" valueColor="var(--adm-success)" />
          <Row label="Session Expiry" value="8 hours from login" />
          <Row label="Two-Factor Authentication" value="Not configured (future)" />
          <div style={{ paddingTop: 8, borderTop: "1px solid var(--adm-border)" }}>
            <button
              onClick={handleSignOutAll}
              style={{
                padding: "9px 16px", borderRadius: 8, fontSize: "0.82rem", fontWeight: 600,
                background: "rgba(239,68,68,0.10)", color: "var(--adm-danger)",
                border: "1.5px solid rgba(239,68,68,0.20)", cursor: "pointer",
              }}
            >
              Sign Out All Sessions
            </button>
          </div>
        </div>
      ),
    },
    {
      icon: <Settings size={18} />,
      title: "Map Configuration",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Row label="Default Center" value="83.4056, 18.0602 (MVGR Campus)" />
          <Row label="Default Zoom" value="16" />
          <Row label="Map Style" value="Dark Matter (CartoGL)" />
        </div>
      ),
    },
    {
      icon: <Server size={18} />,
      title: "System",
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Row label="Database" value="Not connected — connect via environment variables" valueColor="var(--adm-warning)" />
          <Row label="Student Auth Provider" value="Demo stub — replace authServiceLogin in src/lib/auth.tsx" valueColor="var(--adm-warning)" />
          <Row label="Admin Auth" value="Server-side HMAC cookie session ✓" valueColor="var(--adm-success)" />
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Settings">
      <div style={{ maxWidth: 720, display: "flex", flexDirection: "column", gap: 16 }}>
        {sections.map((s) => (
          <div key={s.title} className="adm-card" style={{ padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18, paddingBottom: 14, borderBottom: "1px solid var(--adm-border)" }}>
              <div style={{ color: "var(--adm-primary)" }}>{s.icon}</div>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "var(--adm-text)" }}>{s.title}</h3>
            </div>
            {s.content}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}

function Row({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
      <span style={{ fontSize: "0.875rem", color: "var(--adm-muted)", flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: "0.875rem", color: valueColor ?? "var(--adm-text)", fontWeight: 500, textAlign: "right" }}>{value}</span>
    </div>
  );
}
