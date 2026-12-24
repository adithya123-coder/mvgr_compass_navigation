import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  MapPin, Building2, Users, MessageSquare,
  CheckCircle2, AlertTriangle, Megaphone, Activity,
  Plus, Map, Eye, ArrowRight,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { getCurrentAdmin } from "@/lib/admin-auth.server";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · Campus Navigator Admin" }] }),
  loader: async () => {
    const admin = await getCurrentAdmin();
    return { admin };
  },
  component: AdminDashboard,
});

function AdminDashboard() {
  const { admin } = Route.useLoaderData();
  const navigate = useNavigate();

  useEffect(() => {
    if (!admin) navigate({ to: "/admin/login" });
  }, [admin, navigate]);

  if (!admin) return null;

  return (
    <AdminLayout title="Dashboard">
      {/* Welcome */}
      <div
        style={{
          background: "var(--adm-grad)",
          borderRadius: 16,
          padding: "24px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
          boxShadow: "0 6px 24px rgba(37,99,235,0.25)",
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: "0.78rem", color: "rgba(255,255,255,0.75)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Welcome back
          </p>
          <h2 style={{ margin: "4px 0 0", fontSize: "1.375rem", fontWeight: 700, color: "#fff" }}>
            Master Admin
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "rgba(255,255,255,0.65)" }}>
            {admin.email} · MVGR Campus Navigator
          </p>
        </div>
        <div style={{ opacity: 0.18, fontSize: "4rem" }}>🏫</div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        <StatCard icon={<MapPin size={20} />} color="var(--adm-primary)" label="Total Locations" loading />
        <StatCard icon={<Building2 size={20} />} color="var(--adm-teal)" label="Facilities" loading />
        <StatCard icon={<Users size={20} />} color="var(--adm-success)" label="Registered Users" loading />
        <StatCard icon={<MessageSquare size={20} />} color="var(--adm-warning)" label="Pending Complaints" loading />
        <StatCard icon={<CheckCircle2 size={20} />} color="var(--adm-primary)" label="Active Buildings" loading />
        <StatCard icon={<AlertTriangle size={20} />} color="var(--adm-danger)" label="Blocked Paths" loading />
        <StatCard icon={<Megaphone size={20} />} color="var(--adm-accent)" label="Published Updates" loading />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Quick actions */}
        <div className="adm-card" style={{ padding: 20 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.95rem", fontWeight: 700, color: "var(--adm-text)" }}>
            Quick Actions
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { icon: <Plus size={15} />, label: "Add Location", to: "/admin/locations" },
              { icon: <Map size={15} />, label: "Manage Campus Map", to: "/admin/map" },
              { icon: <MessageSquare size={15} />, label: "View Complaints", to: "/admin/complaints" },
              { icon: <Users size={15} />, label: "Manage Users", to: "/admin/users" },
              { icon: <Megaphone size={15} />, label: "Create Announcement", to: "/admin/announcements" },
            ].map((a) => (
              <a
                key={a.to}
                href={a.to}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 12px", borderRadius: 10,
                  background: "var(--adm-active-nav)",
                  color: "var(--adm-primary)",
                  textDecoration: "none",
                  fontSize: "0.875rem", fontWeight: 500,
                  transition: "background 0.15s",
                }}
              >
                {a.icon} {a.label} <ArrowRight size={13} style={{ marginLeft: "auto" }} />
              </a>
            ))}
          </div>
        </div>

        {/* System status */}
        <div className="adm-card" style={{ padding: 20 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "0.95rem", fontWeight: 700, color: "var(--adm-text)" }}>
            System Status
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { label: "Authentication", status: "operational" },
              { label: "Campus Data", status: "operational" },
              { label: "Map Data", status: "operational" },
              { label: "Navigation Data", status: "operational" },
              { label: "Database", status: "not_configured" },
            ].map((s) => (
              <div key={s.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.875rem", color: "var(--adm-text)" }}>{s.label}</span>
                <span
                  className="adm-badge"
                  style={{
                    background: s.status === "operational" ? "rgba(16,185,129,0.12)" : "rgba(245,158,11,0.12)",
                    color: s.status === "operational" ? "var(--adm-success)" : "var(--adm-warning)",
                  }}
                >
                  {s.status === "operational" ? "● Operational" : "○ Not configured"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="adm-card" style={{ padding: 20, marginTop: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "var(--adm-text)" }}>Recent Activity</h3>
          <a href="/admin/activity" style={{ fontSize: "0.78rem", color: "var(--adm-primary)", textDecoration: "none" }}>View all</a>
        </div>
        <EmptyState icon={<Activity size={28} />} message="No recent activity" sub="Activity will appear here once you start managing campus data." />
      </div>
    </AdminLayout>
  );
}

function StatCard({ icon, color, label, loading }: { icon: React.ReactNode; color: string; label: string; loading?: boolean }) {
  return (
    <div className="adm-card" style={{ padding: "18px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", color }}>{icon}</div>
      </div>
      {loading
        ? <div className="adm-skeleton" style={{ height: 28, width: "60%", marginBottom: 6 }} />
        : <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--adm-text)" }}>—</div>}
      <div style={{ fontSize: "0.8rem", color: "var(--adm-muted)", fontWeight: 500 }}>{label}</div>
    </div>
  );
}

function EmptyState({ icon, message, sub }: { icon: React.ReactNode; message: string; sub: string }) {
  return (
    <div style={{ textAlign: "center", padding: "32px 20px", color: "var(--adm-muted)" }}>
      <div style={{ marginBottom: 10, opacity: 0.35 }}>{icon}</div>
      <p style={{ margin: "0 0 4px", fontWeight: 600, color: "var(--adm-text)" }}>{message}</p>
      <p style={{ margin: 0, fontSize: "0.82rem" }}>{sub}</p>
    </div>
  );
}
