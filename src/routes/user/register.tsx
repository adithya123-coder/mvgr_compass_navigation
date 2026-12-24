import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  Navigation2,
  Loader2,
  AlertCircle,
  Mail,
  Lock,
  User,
  Phone,
  ChevronLeft,
} from "lucide-react";
import { useAuth, authServiceRegister } from "@/lib/auth";

export const Route = createFileRoute("/user/register")({
  head: () => ({
    meta: [{ title: "Create Account · Campus Navigator" }],
  }),
  component: UserRegister,
});

const schema = z
  .object({
    name: z.string().min(2, "Full name is required"),
    email: z.string().email("Enter a valid email address"),
    phone: z.string().min(10, "Enter a valid phone number"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    studentId: z.string().optional(),
    department: z.string().optional(),
    year: z.string().optional(),
    terms: z.literal(true, { error: () => ({ message: "You must agree to the terms" }) }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type FormValues = z.infer<typeof schema>;

function UserRegister() {
  const { loginAsStudent } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [showCpw, setShowCpw] = useState(false);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError("");
    setLoading(true);
    const result = await authServiceRegister({
      name: values.name,
      email: values.email,
      phone: values.phone,
      password: values.password,
      studentId: values.studentId,
      department: values.department,
      year: values.year,
    });
    setLoading(false);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    loginAsStudent(result.user);
    navigate({ to: "/home", replace: true });
  }

  return (
    <div
      className="admin-root"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        background: "linear-gradient(160deg, #F0F4FF 0%, #F8FAFC 60%, #EFF6FF 100%)",
        padding: "24px 20px 48px",
      }}
    >
      {/* Back */}
      <div style={{ width: "100%", maxWidth: 480, marginBottom: 12 }}>
        <Link
          to="/user/login"
          style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.82rem", color: "var(--adm-muted)", textDecoration: "none" }}
        >
          <ChevronLeft size={14} />
          Back to Sign In
        </Link>
      </div>

      <div
        className="adm-card adm-fade-up"
        style={{ width: "100%", maxWidth: 480, padding: "36px 32px" }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div
            style={{
              width: 52, height: 52, borderRadius: 14,
              background: "var(--adm-grad)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 14px",
              boxShadow: "0 6px 18px rgba(37,99,235,0.30)",
            }}
          >
            <Navigation2 size={26} color="#fff" />
          </div>
          <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700, color: "var(--adm-text)" }}>Create Account</h1>
          <p style={{ margin: "6px 0 0", fontSize: "0.875rem", color: "var(--adm-muted)" }}>
            Join Campus Navigator to save your preferences.
          </p>
        </div>

        {serverError && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 10, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "var(--adm-danger)", fontSize: "0.875rem", marginBottom: 20 }}>
            <AlertCircle size={15} />
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Required fields */}
          <FieldGroup label="Full Name" error={errors.name?.message}>
            <InputWithIcon icon={<User size={15} />} input={<input {...register("name")} type="text" placeholder="Ravi Kumar" className="adm-input" style={inputStyle} autoComplete="name" />} />
          </FieldGroup>

          <FieldGroup label="Email" error={errors.email?.message}>
            <InputWithIcon icon={<Mail size={15} />} input={<input {...register("email")} type="email" placeholder="ravi@example.com" className="adm-input" style={inputStyle} autoComplete="email" />} />
          </FieldGroup>

          <FieldGroup label="Phone Number" error={errors.phone?.message}>
            <InputWithIcon icon={<Phone size={15} />} input={<input {...register("phone")} type="tel" placeholder="+91 99999 99999" className="adm-input" style={inputStyle} autoComplete="tel" />} />
          </FieldGroup>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FieldGroup label="Password" error={errors.password?.message}>
              <div style={{ position: "relative" }}>
                <Lock size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--adm-muted)" }} />
                <input {...register("password")} type={showPw ? "text" : "password"} placeholder="••••••••" className="adm-input" style={{ ...inputStyle, paddingRight: 38 }} autoComplete="new-password" />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--adm-muted)", padding: 2 }}>
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </FieldGroup>
            <FieldGroup label="Confirm Password" error={errors.confirmPassword?.message}>
              <div style={{ position: "relative" }}>
                <Lock size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--adm-muted)" }} />
                <input {...register("confirmPassword")} type={showCpw ? "text" : "password"} placeholder="••••••••" className="adm-input" style={{ ...inputStyle, paddingRight: 38 }} autoComplete="new-password" />
                <button type="button" onClick={() => setShowCpw(!showCpw)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--adm-muted)", padding: 2 }}>
                  {showCpw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </FieldGroup>
          </div>

          {/* Optional fields */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: 12,
              background: "#F8FAFC",
              border: "1px solid var(--adm-border)",
            }}
          >
            <p style={{ margin: "0 0 10px", fontSize: "0.78rem", fontWeight: 600, color: "var(--adm-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Optional — Student Details
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <FieldGroup label="Student ID" error={undefined}>
                <input {...register("studentId")} type="text" placeholder="22A91A0501" className="adm-input" style={{ ...inputStyle, fontSize: "0.82rem" }} />
              </FieldGroup>
              <FieldGroup label="Department" error={undefined}>
                <input {...register("department")} type="text" placeholder="CSE" className="adm-input" style={{ ...inputStyle, fontSize: "0.82rem" }} />
              </FieldGroup>
              <FieldGroup label="Year" error={undefined}>
                <select {...register("year")} className="adm-input" style={{ ...inputStyle, fontSize: "0.82rem" }}>
                  <option value="">—</option>
                  <option value="1">1st Year</option>
                  <option value="2">2nd Year</option>
                  <option value="3">3rd Year</option>
                  <option value="4">4th Year</option>
                </select>
              </FieldGroup>
            </div>
          </div>

          {/* Terms */}
          <div>
            <label style={{ display: "flex", alignItems: "flex-start", gap: 9, cursor: "pointer" }}>
              <input {...register("terms")} type="checkbox" style={{ accentColor: "var(--adm-primary)", width: 15, height: 15, marginTop: 1, flexShrink: 0 }} />
              <span style={{ fontSize: "0.82rem", color: "var(--adm-muted)", lineHeight: 1.4 }}>
                I agree to the{" "}
                <span style={{ color: "var(--adm-primary)", fontWeight: 600 }}>Terms of Service</span>{" "}
                and{" "}
                <span style={{ color: "var(--adm-primary)", fontWeight: 600 }}>Privacy Policy</span>
              </span>
            </label>
            {errors.terms && <p style={{ margin: "4px 0 0 24px", fontSize: "0.78rem", color: "var(--adm-danger)" }}>{errors.terms.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="adm-btn-primary"
            style={{ width: "100%", padding: "13px 20px", fontSize: "0.9375rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            {loading ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> Creating account…</> : "Create Account"}
          </button>
        </form>

        <p style={{ marginTop: 22, textAlign: "center", fontSize: "0.875rem", color: "var(--adm-muted)" }}>
          Already have an account?{" "}
          <Link to="/user/login" style={{ color: "var(--adm-primary)", fontWeight: 600, textDecoration: "none" }}>
            Sign In
          </Link>
        </p>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  paddingLeft: 36,
  paddingRight: 14,
  paddingTop: 10,
  paddingBottom: 10,
};

function FieldGroup({ label, error, children }: { label: string; error: string | undefined; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--adm-text)", marginBottom: 5 }}>
        {label}
      </label>
      {children}
      {error && <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "var(--adm-danger)" }}>{error}</p>}
    </div>
  );
}

function InputWithIcon({ icon, input }: { icon: React.ReactNode; input: React.ReactNode }) {
  return (
    <div style={{ position: "relative" }}>
      <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--adm-muted)" }}>
        {icon}
      </span>
      {input}
    </div>
  );
}
