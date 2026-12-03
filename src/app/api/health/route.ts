import { NextResponse } from "next/server";
import { createPublicClient, createServiceClient } from "@/lib/supabase/clients";
import { getSupabaseAnonKey, getSupabaseSecretKey, getSupabaseUrl } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

type Check = "ok" | "missing" | "error";

/**
 * Setup check for the family: reports which settings are present and whether
 * the database answers — never the values themselves.
 */
export async function GET() {
  const settings = {
    NEXT_PUBLIC_SUPABASE_URL: getSupabaseUrl() ? "ok" : "missing",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: getSupabaseAnonKey() ? "ok" : "missing",
    SUPABASE_SERVICE_ROLE_KEY: getSupabaseSecretKey() ? "ok" : "missing",
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ? "ok" : "missing (optional)",
    RATE_LIMIT_SALT: process.env.RATE_LIMIT_SALT ? "ok" : "missing (optional)",
  };

  let database: Check = "missing";
  let databaseDetail: string | undefined;
  const pub = createPublicClient();
  if (pub) {
    const { data, error } = await pub.from("memorial_profile").select("id").limit(1);
    database = error ? "error" : "ok";
    if (error) databaseDetail = hint(error.message);
    else if (!data?.length) databaseDetail = "Connected, but supabase/seed.sql has not been run yet.";
  }

  let submissions: Check = "missing";
  let submissionsDetail: string | undefined;
  let mode: "full" | "written tributes only" | "off" = "off";
  const service = createServiceClient();
  if (service) {
    const { error } = await service.from("photo_submissions").select("id", { count: "exact", head: true });
    submissions = error ? "error" : "ok";
    if (error) submissionsDetail = hint(error.message);
    else mode = "full";
  } else if (pub) {
    const { error } = await pub.rpc("tribute_fallback_ready");
    if (error) {
      submissionsDetail =
        "Add the secret key (SUPABASE_SERVICE_ROLE_KEY), or run supabase/migrations/20261203000000_public_tribute_fallback.sql to accept written tributes without it.";
    } else {
      submissions = "ok";
      mode = "written tributes only";
      submissionsDetail = "Written tributes work. Add the secret key to also accept photographs from visitors.";
    }
  }

  // Names only (never values) of runtime settings that look Supabase-related,
  // to spot typos or a secret saved in the wrong place.
  let runtimeNames: string[] = [];
  try {
    runtimeNames = Object.keys(process.env)
      .filter((k) => /supabase|secret|service|salt|site_url/i.test(k))
      .sort();
  } catch {
    runtimeNames = [];
  }

  const ready = database === "ok" && submissions === "ok";
  return NextResponse.json(
    {
      ready,
      summary: ready
        ? mode === "full"
          ? "Everything is connected. Tributes and photographs can be received."
          : "Written tributes can be received. Add the secret key to accept photographs from visitors."
        : "Something is missing — see the details below.",
      settings,
      runtimeSettingNames: runtimeNames,
      database: { status: database, detail: databaseDetail },
      submissions: { status: submissions, mode, detail: submissionsDetail },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

function hint(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("does not exist") || m.includes("could not find the table") || m.includes("schema cache")) {
    return "Tables are missing: run the two files in supabase/migrations in the Supabase SQL Editor.";
  }
  if (m.includes("invalid api key") || m.includes("jwt") || m.includes("unauthorized")) {
    return "Supabase rejected the key: check it was copied in full from Project Settings → API Keys.";
  }
  return "Supabase returned an error. Check the URL and keys.";
}
