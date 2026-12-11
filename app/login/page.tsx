"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo, ErrorNote, friendlyAuthError } from "@/components/ui";
import { signIn } from "@/lib/data";
import { useAuth, homeFor } from "@/lib/auth";
import { DEMO_MODE, enterAs } from "@/lib/demo";

export default function Login() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && profile) router.replace(homeFor(profile.role));
  }, [loading, profile, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const role = await signIn(email.trim(), password);
      router.replace(homeFor(role));
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="mx-auto w-full max-w-page px-5 py-5 sm:px-8">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-[460px] flex-1 px-5 pb-16 pt-10">
        <h1 className="text-[44px]">Welcome back</h1>
        <p className="mt-3 text-ink-soft">Sign in with the email you used to start your case. Staff only ever see your alias.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input id="password" type="password" required autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" className="btn-primary w-full py-3.5" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-8 space-y-3 border-t border-line pt-6 text-[14.5px] text-ink-soft">
          <p>
            New here?{" "}
            <Link href="/start" className="link">
              Start privately
            </Link>
          </p>
          <p>Started anonymously? Open SafeCircle in the same browser; your case is still there.</p>
          <p>
            University staff?{" "}
            <Link href="/staff" className="link">
              Staff sign in
            </Link>
          </p>
          {DEMO_MODE && (
            <p>
              Presenting?{" "}
              <button
                className="link"
                onClick={async () => {
                  setBusy(true);
                  try {
                    router.replace(await enterAs("student"));
                  } catch (e: any) {
                    setError(e?.message);
                    setBusy(false);
                  }
                }}
              >
                Continue as the sample student
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
