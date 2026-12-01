"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";

export function LoginForm({ showSignOut }: { showSignOut?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = getBrowserClient();
    if (!supabase) return setError("Supabase is not configured.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      setError(
        error.message.toLowerCase().includes("invalid")
          ? "That email and password don't match. Please try again."
          : "We couldn't sign you in. Please try again in a moment.",
      );
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  async function signOut() {
    await getBrowserClient()?.auth.signOut();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
        />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-[#8a3f2f]">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !email || !password} className="btn btn-primary w-full">
        {busy && <Loader2 aria-hidden className="size-4 animate-spin" />}
        {busy ? "Signing in…" : "Sign in"}
      </button>
      {showSignOut && (
        <button type="button" onClick={signOut} className="btn btn-outline w-full">
          Sign out of this account
        </button>
      )}
    </form>
  );
}
