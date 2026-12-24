/**
 * AuthLoginShell
 *
 * Shared visual shell for ALL login pages (Student + Admin).
 * Controls 100% of the layout, card, background, spacing, and typography.
 * Each page only provides its own icon, title, subtitle, form, and footer slot.
 *
 * DO NOT add page-specific styles here.
 * DO NOT duplicate this logic in individual login pages.
 */

import { Link } from "@tanstack/react-router";
import { ChevronLeft, AlertCircle } from "lucide-react";
import type { ReactNode, CSSProperties } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthLoginShellProps {
  /** Icon element placed inside the icon container (e.g. <Navigation2 /> or <Shield />) */
  icon: ReactNode;
  /** Page heading — "Welcome Back" or "Master Admin" */
  title: string;
  /** Sub-heading below the title */
  subtitle: string;
  /** The login form JSX */
  form: ReactNode;
  /** Optional content rendered below the form (e.g. "Protected administrator access" or "Don't have an account?") */
  footer?: ReactNode;
  /** Server-side error message to display in the error banner */
  serverError?: string;
  /** Where the back-link navigates (defaults to "/") */
  backTo?: string;
}

// ─── Shared inline style tokens (identical to student login) ──────────────────
// We use inline styles here so both pages get the SAME values regardless of which
// CSS classes are loaded. The values are copied verbatim from user/login.tsx.

const S = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    // Deep dark Campus Navigator background — matches Student Home
    background: `
      radial-gradient(circle at 50% 0%,   rgba(37,99,235,0.12)  0%, transparent 32%),
      radial-gradient(circle at 85% 50%,  rgba(0,229,255,0.05)  0%, transparent 38%),
      radial-gradient(circle at 15% 75%,  rgba(124,92,255,0.04) 0%, transparent 35%),
      #050B16
    `,
    padding: "24px 20px",
  } satisfies CSSProperties,

  backWrap: {
    width: "100%",
    maxWidth: 440,
    marginBottom: 12,
  } satisfies CSSProperties,

  backLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: "0.82rem",
    color: "var(--adm-muted)",
    textDecoration: "none",
  } satisfies CSSProperties,

  card: {
    width: "100%",
    maxWidth: 440,
    padding: "36px 32px",
  } satisfies CSSProperties,

  header: {
    textAlign: "center",
    marginBottom: 28,
  } satisfies CSSProperties,

  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    background: "var(--adm-grad)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 14px",
    boxShadow: "0 6px 18px rgba(37,99,235,0.30)",
  } satisfies CSSProperties,

  title: {
    margin: 0,
    fontSize: "1.5rem",
    fontWeight: 700,
    color: "var(--adm-text)",
  } satisfies CSSProperties,

  subtitle: {
    margin: "6px 0 0",
    fontSize: "0.875rem",
    color: "var(--adm-muted)",
  } satisfies CSSProperties,

  errorBanner: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 14px",
    borderRadius: 10,
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.2)",
    color: "var(--adm-danger)",
    fontSize: "0.875rem",
    marginBottom: 20,
  } satisfies CSSProperties,
} as const;

// ─── Component ────────────────────────────────────────────────────────────────

export function AuthLoginShell({
  icon,
  title,
  subtitle,
  form,
  footer,
  serverError,
  backTo = "/",
}: AuthLoginShellProps) {
  return (
    <div className="admin-root" style={S.page}>
      {/* ── Back to role selection ── */}
      <div style={S.backWrap}>
        <Link to={backTo} style={S.backLink}>
          <ChevronLeft size={14} />
          Back to role selection
        </Link>
      </div>

      {/* ── Login card ── */}
      <div className="adm-card adm-fade-up" style={S.card}>

        {/* Header: icon + title + subtitle */}
        <div style={S.header}>
          <div style={S.iconWrap}>
            {icon}
          </div>
          <h1 style={S.title}>{title}</h1>
          <p style={S.subtitle}>{subtitle}</p>
        </div>

        {/* Error banner */}
        {serverError && (
          <div style={S.errorBanner}>
            <AlertCircle size={15} />
            {serverError}
          </div>
        )}

        {/* Form slot */}
        {form}

        {/* Footer slot */}
        {footer && footer}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
