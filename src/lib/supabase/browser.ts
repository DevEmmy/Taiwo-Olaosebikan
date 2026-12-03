"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "./env";

let client: ReturnType<typeof createBrowserClient> | null = null;

export function getBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  client ??= createBrowserClient(getSupabaseUrl(), getSupabaseAnonKey());
  return client;
}
