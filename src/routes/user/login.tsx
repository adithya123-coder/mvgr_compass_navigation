import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  Navigation2,
  Loader2,
} from "lucide-react";
import { useAuth, authServiceLogin } from "@/lib/auth";
import { AuthLoginShell } from "@/components/auth/AuthLoginShell";
import { AuthField, AuthDivider, authFormStyles } from "@/components/auth/AuthFormParts";

export const Route = createFileRoute("/user/login")({
  head: () => ({
    meta: [{ title: "Sign In · Campus Navigator" }],
  }),
  component: UserLogin,
});

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});
type FormValues = z.infer<typeof schema>;

function UserLogin() {
  const { session, loginAsStudent, loginAsGuest } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Already authenticated — go straight to app
  useEffect(() => {
    if (session.role !== null) {
      navigate({ to: "/home", replace: true });
    }
  }, [session.role, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError("");
    setLoading(true);
    const result = await authServiceLogin({
      email: values.email,
      password: values.password,
      rememberMe: values.rememberMe,
    });
    setLoading(false);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    loginAsStudent(result.user);
    navigate({ to: "/home", replace: true });
  }

  function handleGuest() {
    loginAsGuest();
    navigate({ to: "/home", replace: true });
  }

  const form = (
    <form onSubmit={handleSubmit(onSubmit)} style={authFormStyles.form}>
      {/* Email */}
      <AuthField label="Email" error={errors.email?.message}>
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
            placeholder="you@example.com"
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
          >
            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </AuthField>

      {/* Remember + Forgot */}
      <div style={authFormStyles.rememberRow}>
        <label style={authFormStyles.rememberLabel}>
          <input {...register("rememberMe")} type="checkbox" style={authFormStyles.checkbox} />
          Remember me
        </label>
        <button type="button" style={authFormStyles.secondaryAction}>
          Forgot password?
        </button>
      </div>

      {/* Sign In */}
      <button
        type="submit"
        disabled={loading}
        className="adm-btn-primary"
        style={authFormStyles.submitBtn}
      >
        {loading ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Signing in…</> : "Sign In"}
      </button>

      {/* Divider */}
      <AuthDivider />

      {/* Continue as Guest */}
      <button
        type="button"
        onClick={handleGuest}
        className="adm-btn-ghost"
        style={authFormStyles.ghostBtn}
      >
        Continue as Guest
      </button>
    </form>
  );

  const footer = (
    <p style={authFormStyles.footerText}>
      Don't have an account?{" "}
      <Link to="/user/register" style={authFormStyles.footerLink}>
        Create Account
      </Link>
    </p>
  );

  return (
    <AuthLoginShell
      icon={<Navigation2 size={26} color="#fff" />}
      title="Welcome Back"
      subtitle="Sign in to continue exploring your campus."
      serverError={serverError}
      form={form}
      footer={footer}
    />
  );
}
