import { headers } from "next/headers";

type RequiredEnvName = "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY";

function getRequiredEnv(name: RequiredEnvName): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getSupabaseEnv() {
  return {
    url: getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: getRequiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  };
}

/** Fallback when request headers are unavailable (e.g. tests). */
function appUrlFromEnv(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ?? "";
  const looksLocal = configured.includes("localhost") || configured.includes("127.0.0.1");

  if (looksLocal && configured) {
    return configured;
  }

  if (process.env.VERCEL && process.env.VERCEL_URL) {
    const fromVercel = `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, "")}`;
    if (!configured) {
      return fromVercel;
    }
  }

  if (!configured) {
    throw new Error("Missing required environment variable: NEXT_PUBLIC_APP_URL");
  }

  return configured;
}

/**
 * OAuth `redirectTo` base URL: use the **current request origin** (Host / forwarded
 * host) so after Google sign-in you land on the same deployment you started from
 * (preview URL, custom domain, or production). Falls back to `appUrlFromEnv()` if
 * headers are missing.
 */
export async function getAppUrlForAuth(): Promise<string> {
  const h = await headers();
  const directHost = h.get("host")?.split(",")[0]?.trim();
  const forwardedHost =
    h.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    h.get("x-vercel-forwarded-host")?.split(",")[0]?.trim();

  // Prefer the real browser host for local dev. Proxies / `vercel dev` can set
  // x-forwarded-host to production while Host is still localhost:3000.
  const host =
    directHost && (directHost.includes("localhost") || directHost.includes("127.0.0.1"))
      ? directHost
      : forwardedHost || directHost;

  let proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (!proto) {
    proto =
      host && (host.includes("localhost") || host.includes("127.0.0.1")) ? "http" : process.env.VERCEL ? "https" : "http";
  }

  if (host) {
    return `${proto}://${host}`.replace(/\/$/, "");
  }

  return appUrlFromEnv();
}

export function getAuthEnv() {
  return {
    appUrl: appUrlFromEnv()
  };
}

export function getAdminEmail(): string | undefined {
  return process.env.ADMIN_EMAIL;
}
