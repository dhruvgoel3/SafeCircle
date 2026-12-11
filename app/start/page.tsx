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
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [program, setProgram] = useState("");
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
      else await signUpStudent(email.trim(), password, { name: name.trim(), roll: roll.trim(), program: program.trim() });
      router.replace("/student/new");
    } catch (err) {
      submitting.current = false;
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-page items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link href="/login" className="link text-[14px]">
          I already have an account
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10">
        <p className="eyebrow">Step 1 of 4</p>
        <h1 className="mt-3 text-[44px] sm:text-[56px]">How would you like to start?</h1>
        <p className="mt-4 max-w-[56ch] text-[17px] text-ink-soft">
          Either way, staff will only know you by a random name like <span className="font-semibold text-ink">Quiet Falcon</span> until you
          decide to tell them who you are.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2" role="radiogroup" aria-label="How to start">
          <Option
            selected={mode === "anon"}
            onSelect={() => setMode("anon")}
            icon={<EyeOff className="h-5 w-5" aria-hidden />}
            title="Stay fully anonymous"
            body="No email, no roll number. Help that doesn't need your records starts straight away. Attendance, tutor and hostel tasks wait until you choose to share."
          />
          <Option
            selected={mode === "email"}
            onSelect={() => setMode("email")}
            icon={<Mail className="h-5 w-5" aria-hidden />}
            title="Sign up with my university details"
            body="Email, name and roll number. Staff still see a random name; record teams get your roll number only if you tick a box on your plan. Sign in from any device."
          />
        </div>

        <form onSubmit={go} className="panel mt-4 p-6 sm:p-7">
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
              <div>
                <label htmlFor="name" className="label">
                  Full name
                </label>
                <input id="name" required autoComplete="name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="roll" className="label">
                  Roll number
                </label>
                <input id="roll" required className="field" value={roll} onChange={(e) => setRoll(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="program" className="label">
                  Programme and year
                </label>
                <input id="program" required className="field" placeholder="B.Tech CSE, 3rd year" value={program} onChange={(e) => setProgram(e.target.value)} />
              </div>
            </div>
          )}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-[13.5px] text-ink-soft">
              <Lock className="h-4 w-4" aria-hidden />
              Nothing is shared until you check and start your plan.
            </p>
            <button type="submit" className="btn-primary px-7 py-3.5" disabled={busy}>
              {busy ? "Setting up…" : mode === "anon" ? "Start anonymously" : "Create my account"}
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
        "border p-6 text-left transition-colors",
        selected ? "border-ink bg-white" : "border-transparent bg-paper hover:border-line-strong"
      )}
    >
      <div className="flex items-center justify-between">
        <span className={cx("flex h-11 w-11 items-center justify-center rounded-full", selected ? "bg-lime text-ink" : "bg-white text-ink-soft")}>{icon}</span>
        <span className={cx("h-5 w-5 rounded-full border", selected ? "border-ink bg-ink shadow-[inset_0_0_0_4px_#fff]" : "border-line-strong bg-white")} aria-hidden />
      </div>
      <h2 className="mt-6 text-[21px] font-medium">{title}</h2>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{body}</p>
    </button>
  );
}
