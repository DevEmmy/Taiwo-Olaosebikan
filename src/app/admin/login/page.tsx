import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { getAdmin } from "@/lib/auth";
import { getProfile } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="min-h-dvh px-5 py-16">
        <SetupNotice />
      </main>
    );
  }
  if (await getAdmin()) redirect("/admin");
  const [{ error }, profile] = await Promise.all([searchParams, getProfile()]);

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="block text-center">
          <span className="eyebrow">Family dashboard</span>
          <span className="mt-3 block font-serif text-3xl text-charcoal">{profile.fullName}</span>
        </Link>
        <div className="paper mt-10 border border-sand-deep p-7 sm:p-8">
          <h1 className="text-2xl">Sign in</h1>
          <p className="mt-2 text-sm text-mist">For family administrators only.</p>
          {error === "unauthorized" && (
            <p role="alert" className="mt-4 rounded-md bg-[#f6e9e3] p-3 text-sm text-[#6e3324]">
              This account is not an administrator of the memorial. Ask the site owner to add you.
            </p>
          )}
          <LoginForm showSignOut={error === "unauthorized"} />
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="link-underline text-mist">
            Back to the memorial
          </Link>
        </p>
      </div>
    </main>
  );
}
