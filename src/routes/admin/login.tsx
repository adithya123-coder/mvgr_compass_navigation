import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  Shield,
  Lock,
  Loader2,
} from "lucide-react";
import { loginAdmin, loginGuestAdmin } from "@/lib/admin-auth.server";
import { AuthLoginShell } from "@/components/auth/AuthLoginShell";
import { AuthField, AuthDivider, authFormStyles } from "@/components/auth/AuthFormParts";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [{ title: "Admin Login · Campus Navigator" }],
  }),
  component: AdminLogin,
});

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
  rememberSession: z.boolean().optional(),
});
type FormValues = z.infer<typeof schema>;

function AdminLogin() {
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  // ── Master Admin credential authentication ────────────────────────────────
  async function onSubmit(values: FormValues) {
    setServerError("");
    setLoading(true);
    try {
      const result = await loginAdmin({ data: { email: values.email, password: values.password } });
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      navigate({ to: "/admin/dashboard" });
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // ── Guest / Demo Admin access (bypasses login credentials to /admin/dashboard)
  async function handleGuestAdmin() {
    setServerError("");
    setGuestLoading(true);
    try {
      const result = await loginGuestAdmin();
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      navigate({ to: "/admin/dashboard" });
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setGuestLoading(false);
    }
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  const form = (
    <form onSubmit={handleSubmit(onSubmit)} style={authFormStyles.form}>
      {/* Admin Email */}
      <AuthField label="Admin Email" error={errors.email?.message}>
        <div style={authFormStyles.inputWrap}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={authFormStyles.icon}
          >
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          <input
            {...register("email")}
            type="email"
            placeholder="admin@mvgrcoe.edu.in"
            className="adm-input"
            style={authFormStyles.input}
            autoComplete="email"
          />
        </div>
      </AuthField>

      {/* Password */}
      <AuthField label="Password" error={errors.password?.message}>
        <div style={authFormStyles.inputWrap}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={authFormStyles.icon}
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <input
            {...register("password")}
            type={showPw ? "text" : "password"}
            placeholder="••••••••"
            className="adm-input"
            style={authFormStyles.inputPw}
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            style={authFormStyles.pwToggle}
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </AuthField>

      {/* Remember session */}
      <div style={authFormStyles.rememberRow}>
        <label style={authFormStyles.rememberLabel}>
          <input {...register("rememberSession")} type="checkbox" style={authFormStyles.checkbox} />
          Remember session
        </label>
      </div>

      {/* Sign In */}
      <button
        type="submit"
        disabled={loading || guestLoading}
        className="adm-btn-primary"
        style={authFormStyles.submitBtn}
      >
        {loading
          ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Signing in…</>
          : "Sign In"}
      </button>

      {/* Divider */}
      <AuthDivider text="OR DEMO ACCESS" />

      {/* Continue as Guest Admin (Demo) */}
      <button
        type="button"
        disabled={loading || guestLoading}
        onClick={handleGuestAdmin}
        className="adm-btn-ghost"
        style={authFormStyles.ghostBtn}
      >
        {guestLoading
          ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Entering demo…</>
          : "Continue as Guest Admin"}
      </button>
    </form>
  );

  // ── Footer ────────────────────────────────────────────────────────────────
  const footer = (
    <p style={authFormStyles.protectedRow}>
      <Lock size={13} style={{ opacity: 0.7 }} />
      Protected administrator access
    </p>
  );

  return (
    <AuthLoginShell
      icon={<Shield size={26} color="#fff" />}
      title="Master Admin"
      subtitle="Sign in to manage the MVGR campus navigation system."
      serverError={serverError}
      form={form}
      footer={footer}
    />
  );
}
