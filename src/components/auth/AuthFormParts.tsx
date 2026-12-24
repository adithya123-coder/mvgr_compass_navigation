/**
 * AuthFormParts
 *
 * Shared form primitive components used by Student Login and Admin Login.
 * Every style value is identical between the two pages.
 * Only `placeholder` / `label text` / `register()` targets differ.
 */

import type { CSSProperties, ReactNode } from "react";

// ─── Shared style tokens (verbatim from user/login.tsx) ───────────────────────

export const authFormStyles = {
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 18,
  } satisfies CSSProperties,

  fieldWrap: {} satisfies CSSProperties,

  label: {
    display: "block",
    fontSize: "0.82rem",
    fontWeight: 600,
    color: "var(--adm-text)",
    marginBottom: 6,
  } satisfies CSSProperties,

  inputWrap: {
    position: "relative",
  } satisfies CSSProperties,

  icon: {
    position: "absolute",
    left: 12,
    top: "50%",
    transform: "translateY(-50%)",
    color: "var(--adm-muted)",
  } satisfies CSSProperties,

  input: {
    paddingLeft: 38,
    paddingRight: 14,
    paddingTop: 11,
    paddingBottom: 11,
  } satisfies CSSProperties,

  inputPw: {
    paddingLeft: 38,
    paddingRight: 42,
    paddingTop: 11,
    paddingBottom: 11,
  } satisfies CSSProperties,

  pwToggle: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "var(--adm-muted)",
    padding: 2,
  } satisfies CSSProperties,

  fieldError: {
    margin: "4px 0 0",
    fontSize: "0.78rem",
    color: "var(--adm-danger)",
  } satisfies CSSProperties,

  rememberRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  } satisfies CSSProperties,

  rememberLabel: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: "0.82rem",
    color: "var(--adm-muted)",
    cursor: "pointer",
  } satisfies CSSProperties,

  checkbox: {
    accentColor: "var(--adm-primary)",
    width: 15,
    height: 15,
  } satisfies CSSProperties,

  secondaryAction: {
    background: "none",
    border: "none",
    fontSize: "0.82rem",
    color: "var(--adm-primary)",
    cursor: "pointer",
    fontWeight: 500,
  } satisfies CSSProperties,

  submitBtn: {
    width: "100%",
    padding: "13px 20px",
    fontSize: "0.9375rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  } satisfies CSSProperties,

  divider: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  } satisfies CSSProperties,

  dividerLine: {
    flex: 1,
    height: 1,
    background: "var(--adm-border)",
  } satisfies CSSProperties,

  dividerText: {
    fontSize: "0.78rem",
    color: "var(--adm-muted)",
  } satisfies CSSProperties,

  ghostBtn: {
    width: "100%",
    padding: "12px 20px",
    fontSize: "0.9rem",
  } satisfies CSSProperties,

  footerText: {
    marginTop: 22,
    textAlign: "center",
    fontSize: "0.875rem",
    color: "var(--adm-muted)",
  } satisfies CSSProperties,

  footerLink: {
    color: "var(--adm-primary)",
    fontWeight: 600,
    textDecoration: "none",
  } satisfies CSSProperties,

  protectedRow: {
    marginTop: 22,
    textAlign: "center",
    fontSize: "0.82rem",
    color: "var(--adm-muted)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  } satisfies CSSProperties,
} as const;

// ─── Field component ──────────────────────────────────────────────────────────

interface AuthFieldProps {
  label: string;
  error?: string;
  children: ReactNode;
}

export function AuthField({ label, error, children }: AuthFieldProps) {
  return (
    <div>
      <label style={authFormStyles.label}>{label}</label>
      {children}
      {error && <p style={authFormStyles.fieldError}>{error}</p>}
    </div>
  );
}

// ─── Divider component ────────────────────────────────────────────────────────

export function AuthDivider({ text = "OR" }: { text?: string }) {
  return (
    <div style={authFormStyles.divider}>
      <div style={authFormStyles.dividerLine} />
      <span style={authFormStyles.dividerText}>{text}</span>
      <div style={authFormStyles.dividerLine} />
    </div>
  );
}
