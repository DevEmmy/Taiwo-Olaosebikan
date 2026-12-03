/**
 * Supabase settings.
 *
 * NEXT_PUBLIC_* values are normally baked in when the site is built. To be
 * forgiving about where they were configured, the server also reads them at
 * runtime (e.g. Cloudflare Worker variables), and admin pages pass them to the
 * browser (see SupabasePublicConfig). Both values are public by design.
 */

declare global {
   
  var __SUPABASE_PUBLIC__: { url: string; key: string } | undefined;
}

function runtimeEnv(name: string): string {
  try {
    // Dynamic lookup on purpose: not replaced at build time.
    return (typeof process !== "undefined" && process.env?.[name]) || "";
  } catch {
    return "";
  }
}

export function getSupabaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    runtimeEnv("NEXT_PUBLIC_SUPABASE_URL") ||
    globalThis.__SUPABASE_PUBLIC__?.url ||
    ""
  ).replace(/\/+$/, "");
}

export function getSupabaseAnonKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    runtimeEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") ||
    globalThis.__SUPABASE_PUBLIC__?.key ||
    ""
  );
}

/** Server only. Accepts the legacy service_role key or the new secret key. */
export function getSupabaseSecretKey(): string {
  return runtimeEnv("SUPABASE_SERVICE_ROLE_KEY") || runtimeEnv("SUPABASE_SECRET_KEY");
}

/** True once the Supabase URL and publishable (anon) key are available. */
export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}
