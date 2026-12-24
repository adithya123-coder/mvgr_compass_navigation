/**
 * src/lib/admin-auth.server.ts
 *
 * Server-side admin authentication using TanStack Start server functions.
 * All exports are createServerFn() — they execute server-side and are safe to
 * import from route files (the framework bridges them via RPC).
 *
 * ⚠️  Credentials are ONLY read from process.env — never exposed to the browser.
 *
 * ROOT CAUSE FIX (2026-09-21):
 *   setCookie() / useSession() from @tanstack/react-start/server both write cookies
 *   to the h3 event's response headers. However, TanStack Start's serializeResult()
 *   creates a brand-new Response() object with ONLY Content-Type and X_TSS_SERIALIZED
 *   headers — it never reads or copies the h3 event headers on success (2xx).
 *   mergeEventResponseHeaders() only runs for non-2xx (error/redirect) responses.
 *   The session cookie was therefore silently dropped on every successful login.
 *
 *   Fix: For loginAdmin, return a raw Response object with the Set-Cookie header
 *   explicitly set. TanStack Start passes raw Response objects through unchanged
 *   (with X_TSS_RAW_RESPONSE: true), so the browser receives the cookie correctly.
 *
 *   For getCurrentAdmin (GET loader), the cookie is sent by the browser in the
 *   Cookie request header, so we read it via getCookie() as before.
 *
 *   For logoutAdmin, same pattern — return a raw Response with an expired cookie.
 */

import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { z } from "zod";

// ── Constants ──────────────────────────────────────────────────────────────

const SESSION_COOKIE = "cn_admin_session";
const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours in seconds

// ── Crypto helpers ─────────────────────────────────────────────────────────

/** Constant-time string comparison — prevents timing attacks. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/** HMAC-SHA-256 sign a payload string. Returns base64. */
async function sign(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

/** Build a signed session token: base64(json).hmac */
async function buildToken(email: string, secret: string): Promise<string> {
  const payload = btoa(
    JSON.stringify({
      role: "master_admin",
      email,
      exp: Date.now() + SESSION_MAX_AGE * 1000,
    }),
  );
  const mac = await sign(payload, secret);
  return `${payload}.${mac}`;
}

/** Verify a token. Returns admin payload or null. */
async function verifyToken(
  token: string,
  secret: string,
): Promise<{ role: string; email: string } | null> {
  try {
    const dot = token.lastIndexOf(".");
    if (dot === -1) return null;
    const payload = token.slice(0, dot);
    const mac = token.slice(dot + 1);
    const expectedMac = await sign(payload, secret);
    if (!safeEqual(expectedMac, mac)) return null;
    const parsed = JSON.parse(atob(payload)) as {
      role: string;
      email: string;
      exp: number;
    };
    if (parsed.exp < Date.now()) return null;
    return { role: parsed.role, email: parsed.email };
  } catch {
    return null;
  }
}

/** Build a Set-Cookie header string. */
function buildSetCookieHeader(
  name: string,
  value: string,
  maxAge: number,
  isProduction: boolean,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Max-Age=${maxAge}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (isProduction) parts.push("Secure");
  return parts.join("; ");
}

// ── Server functions (public RPC API) ─────────────────────────────────────

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type LoginResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

/**
 * loginAdmin — validates credentials against server-side env vars.
 * Never returns or logs the password. Returns a raw Response with Set-Cookie
 * so TanStack Start passes the cookie header through to the browser unchanged.
 *
 * The client receives a Response body of { ok, email } or { ok, error }.
 * The loginAdmin() client-side call returns the parsed body automatically.
 */
export const loginAdmin = createServerFn({ method: "POST" })
  .validator(loginSchema)
  .handler(async ({ data }): Promise<LoginResult> => {
    const adminEmail = process.env.ADMIN_EMAIL ?? "";
    const adminPassword = process.env.ADMIN_PASSWORD ?? "";
    const sessionSecret =
      process.env.SESSION_SECRET ?? "dev-secret-change-in-production-min32chars!!";

    // Safe existence diagnostic — never logs values
    console.log("[auth] env check:", {
      hasAdminEmail: Boolean(process.env.ADMIN_EMAIL),
      hasAdminPassword: Boolean(process.env.ADMIN_PASSWORD),
      hasSessionSecret: Boolean(process.env.SESSION_SECRET),
    });

    if (!adminEmail || !adminPassword) {
      console.error("[auth] ADMIN_EMAIL or ADMIN_PASSWORD are not configured.");
      return { ok: false, error: "Server configuration error. Please contact support." };
    }

    const emailOk = safeEqual(
      data.email.toLowerCase().trim(),
      adminEmail.toLowerCase().trim(),
    );
    const passOk = safeEqual(data.password, adminPassword);

    if (!emailOk || !passOk) {
      return { ok: false, error: "Invalid email or password." };
    }

    const token = await buildToken(adminEmail, sessionSecret);
    const isProduction = process.env.NODE_ENV === "production";
    const setCookieValue = buildSetCookieHeader(
      SESSION_COOKIE,
      token,
      SESSION_MAX_AGE,
      isProduction,
    );

    // Return a raw Response with Set-Cookie header.
    // TanStack Start detects Response objects returned from server functions
    // and passes them through with the headers intact (X_TSS_RAW_RESPONSE: true).
    const result: LoginResult = { ok: true, email: adminEmail };
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setCookieValue,
      },
    }) as unknown as LoginResult;
  });

/**
 * loginGuestAdmin — provides demo/guest access directly into the Master Admin
 * interface without requiring configured credentials. Grants a valid signed
 * admin session so administrators can demo and test all dashboard features.
 */
export const loginGuestAdmin = createServerFn({ method: "POST" }).handler(
  async (): Promise<LoginResult> => {
    const sessionSecret =
      process.env.SESSION_SECRET ?? "dev-secret-change-in-production-min32chars!!";
    const guestEmail = "guest.admin@mvgrcoe.edu.in";
    const token = await buildToken(guestEmail, sessionSecret);
    const isProduction = process.env.NODE_ENV === "production";
    const setCookieValue = buildSetCookieHeader(
      SESSION_COOKIE,
      token,
      SESSION_MAX_AGE,
      isProduction,
    );

    const result: LoginResult = { ok: true, email: guestEmail };
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setCookieValue,
      },
    }) as unknown as LoginResult;
  });

export type AdminIdentity = { email: string; role: "master_admin" } | null;

/**
 * getCurrentAdmin — reads and verifies the session cookie server-side.
 * Returns admin identity or null. Use from route loaders.
 * Reading the cookie works normally via getCookie() since the browser sends
 * cookies in the Cookie request header (no response header issue here).
 */
export const getCurrentAdmin = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminIdentity> => {
    const sessionSecret =
      process.env.SESSION_SECRET ?? "dev-secret-change-in-production-min32chars!!";
    const rawToken = getCookie(SESSION_COOKIE);
    if (!rawToken) return null;
    // Decode the URI-encoded token value
    const token = decodeURIComponent(rawToken);
    const payload = await verifyToken(token, sessionSecret);
    if (!payload || payload.role !== "master_admin") return null;
    return { email: payload.email, role: "master_admin" };
  },
);

/**
 * logoutAdmin — clears the session cookie server-side.
 * Returns a raw Response with an expired Set-Cookie header and valid JSON body
 * so the client receives the cookie-clearing header correctly.
 */
export const logoutAdmin = createServerFn({ method: "POST" }).handler(
  async (): Promise<void> => {
    const isProduction = process.env.NODE_ENV === "production";
    const expiredCookie = buildSetCookieHeader(SESSION_COOKIE, "", 0, isProduction);
    // Must include Content-Type: application/json so client-side serverFnFetcher
    // doesn't throw "expected content-type header to be set"
    return new Response(JSON.stringify(null), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": expiredCookie,
      },
    }) as unknown as void;
  },
);
