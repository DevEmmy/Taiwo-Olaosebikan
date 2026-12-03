import "server-only";

import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseAnonKey, getSupabaseSecretKey, getSupabaseUrl, isSupabaseConfigured } from "./env";

/**
 * Cookie-less anonymous client for public pages. Reads are limited by RLS to
 * public content and approved tributes, whoever is browsing.
 */
export function createPublicClient() {
  if (!isSupabaseConfigured()) return null;
  return createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Client bound to the signed-in user's session (admin pages and actions). */
export async function createSessionClient() {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component; middleware refreshes the session.
        }
      },
    },
  });
}

/**
 * Service-role client. Server-only: used for validated tribute submissions,
 * rate limiting and signing private photo URLs. Never import from client code.
 */
export function createServiceClient() {
  const key = getSupabaseSecretKey();
  if (!isSupabaseConfigured() || !key) return null;
  return createClient(getSupabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
