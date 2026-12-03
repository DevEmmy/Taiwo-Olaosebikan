import type { Metadata } from "next";
import { ToastProvider } from "@/components/admin/ui";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Family Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  // Hand the public Supabase URL and publishable key to the browser, in case
  // they were configured as runtime rather than build variables. Both are
  // public by design; the secret key never leaves the server.
  const config = JSON.stringify({ url: getSupabaseUrl(), key: getSupabaseAnonKey() }).replace(/</g, "\\u003c");
  return (
    <ToastProvider>
      <script dangerouslySetInnerHTML={{ __html: `globalThis.__SUPABASE_PUBLIC__=${config};` }} />
      {children}
    </ToastProvider>
  );
}
