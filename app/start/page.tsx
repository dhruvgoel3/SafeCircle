"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EyeOff, Mail, Lock } from "lucide-react";
import { Logo, ErrorNote, friendlyAuthError } from "@/components/ui";
import { startAnonymous, signUpStudent } from "@/lib/data";
import { useAuth, homeFor } from "@/lib/auth";
import { cx } from "@/lib/helpers";

export default function Start() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [mode, setMode] = useState<"anon" | "email">("anon");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    if (!loading && profile && !submitting.current) router.replace(homeFor(profile.role));
  }, [loading, profile, router]);

  async function go(e?: FormEvent) {
    e?.preventDefault();
    setError("");
    setBusy(true);
    submitting.current = true;
    try {
      if (mode === "anon") await startAnonymous();
      else await signUpStudent(email.trim(), password);
      router.replace("/student/new");
    } catch (err) {
      submitting.current = false;
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Logo />
        <Link href="/login" className="text-[14px] font-semibold text-ink-soft hover:text-ink">
          I already have an account
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-16 pt-6">
        <h1 className="text-[36px] font-semibold leading-tight sm:text-[44px]">How would you like to start?</h1>
        <p className="mt-3 max-w-[56ch] text-[16px] text-ink-soft">
          Either way, staff will only know you by a random name like <span className="font-semibold text-ink">Quiet Falcon</span> until you
          decide to tell them who you are.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2" role="radiogroup" aria-label="How to start">
          <Option
            selected={mode === "anon"}
            onSelect={() => setMode("anon")}
            icon={<EyeOff className="h-5 w-5" aria-hidden />}
            title="Stay fully anonymous"
            body="No email, no password. Your case stays on this device. You can add an email later so you never lose access."
          />
          <Option
            selected={mode === "email"}
            onSelect={() => setMode("email")}
            icon={<Mail className="h-5 w-5" aria-hidden />}
            title="Use my email, kept sealed"
            body="Sign back in from any device. Your email is only used for signing in. No staff member can ever see it."
          />
        </div>

        <form onSubmit={go} className="panel mt-6 p-5 sm:p-6">
          {mode === "email" && (
            <div className="mb-5 grid gap-4 sm:grid-cols-2 animate-fade-in">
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
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
          )}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-[13.5px] text-ink-soft">
              <Lock className="h-4 w-4 text-haven" aria-hidden />
              Nothing is shared until you choose who&rsquo;s in your circle.
            </p>
            <button type="submit" className="btn-primary px-6 py-3" disabled={busy}>
              {busy ? "Setting up…" : mode === "anon" ? "Start anonymously" : "Create private account"}
            </button>
          </div>
          {error && (
            <div className="mt-4">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
        </form>

        <p className="mt-6 text-[13.5px] text-ink-faint">
          In danger right now? Call <a className="font-semibold text-alarm" href="tel:112">112</a> or Tele-MANAS{" "}
          <a className="font-semibold text-alarm" href="tel:14416">14416</a>.
        </p>
      </main>
    </div>
  );
}

function Option({ selected, onSelect, icon, title, body }: { selected: boolean; onSelect: () => void; icon: React.ReactNode; title: string; body: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cx(
        "rounded-lg border bg-paper p-5 text-left transition-colors",
        selected ? "border-haven ring-2 ring-haven-soft" : "border-line hover:border-line-strong"
      )}
    >
      <div className="flex items-center justify-between">
        <span className={cx("flex h-10 w-10 items-center justify-center rounded-full", selected ? "bg-haven text-white" : "bg-mist text-ink-soft")}>{icon}</span>
        <span className={cx("h-4 w-4 rounded-full border-2", selected ? "border-haven bg-haven shadow-[inset_0_0_0_2px_#fff]" : "border-line-strong")} aria-hidden />
      </div>
      <h2 className="mt-4 text-[19px] font-semibold">{title}</h2>
      <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">{body}</p>
    </button>
  );
}
