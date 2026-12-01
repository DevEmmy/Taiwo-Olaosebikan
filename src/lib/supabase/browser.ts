"use client";

import { createBrowserClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

let client: ReturnType<typeof createBrowserClient> | null = null;

export function getBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  client ??= createBrowserClient(supabaseUrl, supabaseAnonKey);
  return client;
}
