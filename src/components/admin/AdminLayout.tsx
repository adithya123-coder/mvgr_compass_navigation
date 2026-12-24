import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Navigation2,
  LayoutDashboard,
  Map,
  MapPin,
  Building2,
  MessageSquare,
  Users,
  Megaphone,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { logoutAdmin } from "@/lib/admin-auth.server";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/admin/dashboard",     label: "Dashboard",         icon: <LayoutDashboard size={18} /> },
  { to: "/admin/map",           label: "Manage Campus Map", icon: <Map size={18} /> },
  { to: "/admin/locations",     label: "Edit Locations",    icon: <MapPin size={18} /> },
  { to: "/admin/facilities",    label: "Facilities",        icon: <Building2 size={18} /> },
  { to: "/admin/complaints",    label: "Complaints",        icon: <MessageSquare size={18} /> },
  { to: "/admin/users",         label: "User Management",   icon: <Users size={18} /> },
  { to: "/admin/announcements", label: "Announcements",     icon: <Megaphone size={18} /> },
  { to: "/admin/activity",      label: "Activity Logs",     icon: <Activity size={18} /> },
  { to: "/admin/settings",      label: "Settings",          icon: <Settings size={18} /> },
];

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
}

export function AdminLayout({ children, title }: AdminLayoutProps) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Close sidebar on route change
  const loc = useLocation();
  useEffect(() => {
    setSidebarOpen(false);
  }, [loc.pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logoutAdmin();
    } finally {
      setLoggingOut(false);
      navigate({ to: "/admin/login" });
    }
  }

  return (
    <div className="admin-root" style={{ display: "flex", minHeight: "100vh" }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 30,
            background: "rgba(0,0,0,0.35)", backdropFilter: "blur(2px)",
          }}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{
          position: "fixed", top: 0, left: 0, bottom: 0,
          width: 256,
          background: "var(--adm-sidebar)",
          borderRight: "1px solid var(--adm-border)",
          zIndex: 40,
          display: "flex",
          flexDirection: "column",
          transition: "transform 0.25s cubic-bezier(0.22,0.68,0,1.2)",
          transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)",
          boxShadow: sidebarOpen ? "4px 0 32px rgba(0,0,0,0.45)" : "none",
        }}
        className="lg-sidebar"
      >
        <AdminSidebar onLogout={handleLogout} loggingOut={loggingOut} />
      </aside>

      {/* Static sidebar for large screens */}
      <style>{`
        @media (min-width: 1024px) {
          .lg-sidebar {
            transform: translateX(0) !important;
            box-shadow: none !important;
            position: relative !important;
            flex-shrink: 0;
          }
          .lg-main { margin-left: 0 !important; }
        }
      `}</style>

      {/* Main area */}
      <div className="lg-main" style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Top header */}
        <AdminHeader
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />

        {/* Page content */}
        <main
          style={{
            flex: 1,
            padding: "24px 20px",
            maxWidth: 1400,
            width: "100%",
            margin: "0 auto",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

// ── Sidebar ────────────────────────────────────────────────────────────────

function AdminSidebar({
  onLogout,
  loggingOut,
}: {
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const loc = useLocation();

  return (
    <>
      {/* Logo */}
      <div
        style={{
          padding: "20px 20px 16px",
          borderBottom: "1px solid var(--adm-border)",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <div
          style={{
            width: 36, height: 36,
            borderRadius: 10,
            background: "var(--adm-grad)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            boxShadow: "0 4px 14px rgba(37,99,235,0.40)",
          }}
        >
          <Navigation2 size={18} color="#fff" />
        </div>
        <div>
          <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--adm-text)" }}>Campus Navigator</div>
          <div style={{ fontSize: "0.7rem", color: "var(--adm-cyan)", fontWeight: 600, letterSpacing: "0.04em" }}>MASTER ADMIN</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "12px 10px", overflowY: "auto" }}>
        {NAV_ITEMS.map((item) => {
          const active = loc.pathname === item.to || loc.pathname.startsWith(item.to + "/");
          return (
            <Link
              key={item.to}
              to={item.to as never}
              className={`adm-nav-item${active ? " active" : ""}`}
              style={{ marginBottom: 2 }}
            >
              {item.icon}
              <span style={{ flex: 1 }}>{item.label}</span>
              {active && <ChevronRight size={14} />}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: "10px", borderTop: "1px solid var(--adm-border)" }}>
        <button
          onClick={onLogout}
          disabled={loggingOut}
          className="adm-nav-item"
          style={{
            width: "100%",
            border: "none",
            background: "none",
            color: "var(--adm-danger)",
            cursor: loggingOut ? "not-allowed" : "pointer",
            opacity: loggingOut ? 0.65 : 1,
          }}
        >
          <LogOut size={18} />
          {loggingOut ? "Signing out…" : "Logout"}
        </button>
      </div>
    </>
  );
}

// ── Header ─────────────────────────────────────────────────────────────────

function AdminHeader({
  title,
  onMenuClick,
  onLogout,
  loggingOut,
}: {
  title: string;
  onMenuClick: () => void;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const [now, setNow] = useState(() => new Date());
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <header
      style={{
        height: 64,
        background: "var(--adm-sidebar)",
        borderBottom: "1px solid var(--adm-border)",
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "0 20px",
        position: "sticky",
        top: 0,
        zIndex: 20,
        boxShadow: "0 1px 0 rgba(148,163,184,0.08)",
      }}
    >
      {/* Mobile menu button */}
      <button
        onClick={onMenuClick}
        className="lg-hide-btn"
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "var(--adm-muted)",
          padding: 6,
          borderRadius: 8,
          display: "flex",
        }}
      >
        <Menu size={20} />
      </button>
      <style>{`@media (min-width: 1024px) { .lg-hide-btn { display: none !important; } }`}</style>

      {/* Page title */}
      <h1
        style={{
          margin: 0,
          fontSize: "1.125rem",
          fontWeight: 700,
          color: "var(--adm-text)",
          flex: 1,
        }}
      >
        {title}
      </h1>

      {/* Date/time */}
      <span style={{ fontSize: "0.8rem", color: "var(--adm-muted)", display: "none" }} className="show-md">
        {now.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" })}
        {" · "}
        {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
      </span>
      <style>{`@media (min-width: 640px) { .show-md { display: block !important; } }`}</style>

      {/* Avatar / profile */}
      <div style={{ position: "relative" }}>
        <button
          onClick={() => setShowMenu(!showMenu)}
          style={{
            width: 36, height: 36,
            borderRadius: 10,
            background: "var(--adm-grad)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
            cursor: "pointer",
            color: "#fff",
            fontSize: "0.875rem",
            fontWeight: 700,
            boxShadow: "0 2px 8px rgba(37,99,235,0.25)",
          }}
        >
          A
        </button>
        {showMenu && (
          <>
            <div
              onClick={() => setShowMenu(false)}
              style={{ position: "fixed", inset: 0, zIndex: 10 }}
            />
            <div
              style={{
                position: "absolute", right: 0, top: 44, zIndex: 20,
                background: "var(--adm-surface)",
                border: "1px solid var(--adm-border)",
                borderRadius: 12,
                boxShadow: "var(--adm-shadow-lg)",
                padding: 6,
                minWidth: 180,
              }}
            >
              <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--adm-border)", marginBottom: 4 }}>
                <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--adm-text)" }}>Master Admin</div>
                <div style={{ fontSize: "0.75rem", color: "var(--adm-muted)" }}>Administrator</div>
              </div>
              <Link
                to="/admin/settings"
                onClick={() => setShowMenu(false)}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 8, fontSize: "0.82rem", color: "var(--adm-text)", textDecoration: "none" }}
              >
                <Settings size={14} /> Settings
              </Link>
              <button
                onClick={() => { setShowMenu(false); onLogout(); }}
                disabled={loggingOut}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 8,
                  width: "100%", border: "none", background: "none", cursor: "pointer",
                  fontSize: "0.82rem", color: "var(--adm-danger)", textAlign: "left",
                }}
              >
                <LogOut size={14} /> {loggingOut ? "Signing out…" : "Logout"}
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
