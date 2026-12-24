import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  MapPin,
  Shield,
  Navigation2,
  ChevronRight,
  Map,
  Search,
  AlertTriangle,
  Users,
  FileText,
  Settings2,
} from "lucide-react";

export const Route = createFileRoute("/")(
  {
    head: () => ({
      meta: [
        { title: "Campus Navigator — MVGR College of Engineering" },
        {
          name: "description",
          content:
            "Smart indoor & outdoor navigation for MVGR College of Engineering — find departments, rooms, faculty, events and emergency help.",
        },
      ],
    }),
    component: RoleSelection,
  },
);

function RoleSelection() {
  const navigate = useNavigate();

  return (
    <div className="rs-root">
      {/* ── Background glows ── */}
      <div className="rs-bg" aria-hidden="true">
        <div className="rs-glow rs-glow-1" />
        <div className="rs-glow rs-glow-2" />
        <div className="rs-glow rs-glow-3" />
      </div>

      <div className="rs-inner">
        {/* ── Branding ── */}
        <header className="rs-header adm-fade-up adm-fade-up-1">
          {/* Logo mark */}
          <div className="rs-logo-wrap">
            <div className="rs-logo">
              <Navigation2 size={30} color="#fff" />
            </div>
          </div>

          {/* Institution badge */}
          <div className="rs-inst-badge">
            <span className="rs-inst-dot" />
            MVGR College of Engineering
          </div>

          <h1 className="rs-title">
            <span className="text-gradient">Campus Navigator</span>
          </h1>

          <p className="rs-subtitle">
            Welcome! Select how you want to access the campus navigation system.
          </p>
        </header>

        {/* ── Role Cards ── */}
        <div className="rs-cards adm-fade-up adm-fade-up-2">
          {/* USER CARD */}
          <RoleCard
            icon={<MapPin size={26} />}
            iconAccent="blue"
            badge="Student / Guest"
            badgeAccent="blue"
            title="User"
            description="Navigate campus, find locations, get directions, explore facilities, and report issues."
            features={[
              { icon: <Map size={13} />, label: "Interactive campus map" },
              { icon: <Navigation2 size={13} />, label: "Turn-by-turn directions" },
              { icon: <Search size={13} />, label: "Explore nearby facilities" },
              { icon: <AlertTriangle size={13} />, label: "Report issues" },
            ]}
            cta="Continue as User"
            ctaAccent="blue"
            onClick={() => navigate({ to: "/user/login" })}
          />

          {/* ADMIN CARD */}
          <RoleCard
            icon={<Shield size={26} />}
            iconAccent="purple"
            badge="Administrator"
            badgeAccent="purple"
            title="Admin"
            description="Manage campus maps, locations, facilities, users, complaints, and system settings."
            features={[
              { icon: <Map size={13} />, label: "Campus map management" },
              { icon: <Users size={13} />, label: "User administration" },
              { icon: <FileText size={13} />, label: "Complaint resolution" },
              { icon: <Settings2 size={13} />, label: "System settings" },
            ]}
            cta="Continue as Admin"
            ctaAccent="purple"
            onClick={() => navigate({ to: "/admin/login" })}
          />
        </div>

        {/* ── Footer ── */}
        <footer className="rs-footer adm-fade-up adm-fade-up-3">
          © {new Date().getFullYear()} MVGR College of Engineering · Chintalavalasa, Vizianagaram
        </footer>
      </div>

      {/* Scoped styles */}
      <style>{`
        /* ── Root shell ── */
        .rs-root {
          min-height: 100vh;
          background: #050B16;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        /* ── Background glow orbs ── */
        .rs-bg {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
        }
        .rs-glow {
          position: absolute;
          border-radius: 9999px;
          filter: blur(80px);
        }
        .rs-glow-1 {
          top: -12%;
          right: -8%;
          width: 520px;
          height: 520px;
          background: radial-gradient(circle, rgba(37,99,235,0.20) 0%, transparent 70%);
        }
        .rs-glow-2 {
          bottom: -8%;
          left: -6%;
          width: 480px;
          height: 480px;
          background: radial-gradient(circle, rgba(0,174,239,0.14) 0%, transparent 70%);
        }
        .rs-glow-3 {
          top: 42%;
          left: 50%;
          transform: translateX(-50%);
          width: 900px;
          height: 320px;
          background: radial-gradient(ellipse, rgba(124,92,255,0.07) 0%, transparent 70%);
        }

        /* ── Inner content ── */
        .rs-inner {
          position: relative;
          z-index: 1;
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: clamp(20px, 5vh, 56px) 20px clamp(16px, 3vh, 32px);
          gap: clamp(20px, 3.5vh, 36px);
        }

        /* ── Header / Branding ── */
        .rs-header {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }

        .rs-logo-wrap {
          margin-bottom: 4px;
        }

        .rs-logo {
          width: 64px;
          height: 64px;
          border-radius: 18px;
          background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 50%, #0ea5e9 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow:
            0 0 0 1px rgba(37,99,235,0.35),
            0 8px 28px rgba(37,99,235,0.45),
            0 2px 6px rgba(0,0,0,0.35);
        }

        .rs-inst-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 9999px;
          background: rgba(37,99,235,0.10);
          border: 1px solid rgba(37,99,235,0.28);
          color: #60a5fa;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.10em;
          text-transform: uppercase;
        }

        .rs-inst-dot {
          display: inline-block;
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          background: #00E5FF;
          box-shadow: 0 0 6px rgba(0,229,255,0.7);
        }

        .rs-title {
          margin: 0;
          font-size: clamp(1.75rem, 5vw, 2.5rem);
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: -0.02em;
        }

        .rs-subtitle {
          margin: 0;
          color: #64748b;
          font-size: 0.9rem;
          max-width: 340px;
          line-height: 1.55;
        }

        /* ── Role cards grid ── */
        .rs-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
          gap: 16px;
          width: 100%;
          max-width: 640px;
        }

        /* ── Individual role card ── */
        .rs-card {
          background: rgba(15, 24, 39, 0.80);
          border: 1px solid rgba(148, 163, 184, 0.12);
          border-radius: 20px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          backdrop-filter: saturate(140%) blur(16px);
          -webkit-backdrop-filter: saturate(140%) blur(16px);
          box-shadow:
            0 1px 3px rgba(0,0,0,0.35),
            0 8px 32px rgba(0,0,0,0.28);
          transition:
            transform 0.22s cubic-bezier(0.22,0.68,0,1.2),
            border-color 0.2s ease,
            box-shadow 0.2s ease;
          cursor: default;
        }
        .rs-card:hover {
          transform: translateY(-4px) scale(1.01);
          border-color: rgba(148,163,184,0.22);
        }
        .rs-card-blue:hover {
          box-shadow:
            0 1px 3px rgba(0,0,0,0.35),
            0 12px 40px rgba(37,99,235,0.20),
            0 0 0 1px rgba(37,99,235,0.15);
        }
        .rs-card-purple:hover {
          box-shadow:
            0 1px 3px rgba(0,0,0,0.35),
            0 12px 40px rgba(124,92,255,0.18),
            0 0 0 1px rgba(124,92,255,0.14);
        }

        /* Icon + badge row */
        .rs-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .rs-icon {
          width: 50px;
          height: 50px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .rs-icon-blue {
          background: rgba(37,99,235,0.14);
          color: #60a5fa;
          border: 1px solid rgba(37,99,235,0.22);
          box-shadow: 0 0 16px rgba(37,99,235,0.18);
        }
        .rs-icon-purple {
          background: rgba(124,92,255,0.14);
          color: #a78bfa;
          border: 1px solid rgba(124,92,255,0.22);
          box-shadow: 0 0 16px rgba(124,92,255,0.18);
        }

        /* Badge pill */
        .rs-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: 9999px;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .rs-badge-blue {
          background: rgba(37,99,235,0.12);
          border: 1px solid rgba(37,99,235,0.25);
          color: #93c5fd;
        }
        .rs-badge-purple {
          background: rgba(124,92,255,0.12);
          border: 1px solid rgba(124,92,255,0.25);
          color: #c4b5fd;
        }

        /* Card title */
        .rs-card-title {
          margin: 0;
          font-size: 1.3rem;
          font-weight: 700;
          color: #f1f5f9;
          letter-spacing: -0.01em;
        }

        /* Card description */
        .rs-card-desc {
          margin: 5px 0 0;
          font-size: 0.84rem;
          color: #64748b;
          line-height: 1.55;
        }

        /* Feature list */
        .rs-features {
          margin: 0;
          padding: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .rs-feature {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.81rem;
          color: #475569;
        }
        .rs-feature-icon-blue {
          color: #60a5fa;
          flex-shrink: 0;
          opacity: 0.9;
        }
        .rs-feature-icon-purple {
          color: #a78bfa;
          flex-shrink: 0;
          opacity: 0.9;
        }

        /* CTA buttons */
        .rs-btn {
          margin-top: 4px;
          width: 100%;
          padding: 13px 20px;
          font-size: 0.9375rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          color: #fff;
          border: none;
          border-radius: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.12s, box-shadow 0.15s, filter 0.15s;
          font-family: inherit;
          letter-spacing: 0.01em;
        }
        .rs-btn:hover {
          opacity: 0.92;
          transform: translateY(-1px);
          filter: brightness(1.08);
        }
        .rs-btn:active {
          transform: scale(0.98);
          opacity: 1;
          filter: none;
        }
        .rs-btn-blue {
          background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #0ea5e9 100%);
          box-shadow:
            0 4px 18px rgba(37,99,235,0.40),
            0 1px 3px rgba(0,0,0,0.25);
        }
        .rs-btn-blue:hover {
          box-shadow:
            0 6px 24px rgba(37,99,235,0.50),
            0 1px 3px rgba(0,0,0,0.25);
        }
        .rs-btn-purple {
          background: linear-gradient(135deg, #1e3a8a 0%, #4f46e5 55%, #7c3aed 100%);
          box-shadow:
            0 4px 18px rgba(124,92,255,0.38),
            0 1px 3px rgba(0,0,0,0.25);
        }
        .rs-btn-purple:hover {
          box-shadow:
            0 6px 24px rgba(124,92,255,0.50),
            0 1px 3px rgba(0,0,0,0.25);
        }

        /* Footer */
        .rs-footer {
          color: #334155;
          font-size: 0.72rem;
          text-align: center;
        }

        /* Responsive: single-column on small screens */
        @media (max-width: 540px) {
          .rs-cards {
            grid-template-columns: 1fr;
            max-width: 360px;
          }
          .rs-inner {
            justify-content: flex-start;
            padding-top: 36px;
          }
        }
      `}</style>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

interface Feature {
  icon: React.ReactNode;
  label: string;
}

interface RoleCardProps {
  icon: React.ReactNode;
  iconAccent: "blue" | "purple";
  badge: string;
  badgeAccent: "blue" | "purple";
  title: string;
  description: string;
  features: Feature[];
  cta: string;
  ctaAccent: "blue" | "purple";
  onClick: () => void;
}

function RoleCard({
  icon,
  iconAccent,
  badge,
  badgeAccent,
  title,
  description,
  features,
  cta,
  ctaAccent,
  onClick,
}: RoleCardProps) {
  return (
    <div className={`rs-card rs-card-${iconAccent}`}>
      {/* Icon + badge row */}
      <div className="rs-card-top">
        <div className={`rs-icon rs-icon-${iconAccent}`}>
          {icon}
        </div>
        <span className={`rs-badge rs-badge-${badgeAccent}`}>
          {badge}
        </span>
      </div>

      {/* Title + description */}
      <div>
        <h2 className="rs-card-title">{title}</h2>
        <p className="rs-card-desc">{description}</p>
      </div>

      {/* Feature list */}
      <ul className="rs-features">
        {features.map((f, i) => (
          <li key={i} className="rs-feature">
            <span className={`rs-feature-icon-${iconAccent}`}>{f.icon}</span>
            {f.label}
          </li>
        ))}
      </ul>

      {/* CTA button — onClick is unchanged */}
      <button
        onClick={onClick}
        className={`rs-btn rs-btn-${ctaAccent}`}
      >
        {cta}
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
