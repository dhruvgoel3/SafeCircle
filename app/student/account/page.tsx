"use client";

import { FormEvent, useState } from "react";
import { CheckCircle2, EyeOff, Mail } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { secureWithEmail } from "@/lib/data";
import { ErrorNote, friendlyAuthError } from "@/components/ui";

export default function Account() {
  const { user, profile } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await secureWithEmail(email.trim(), password);
      await user?.reload();
      setDone(true);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const anonymous = user?.isAnonymous && !done;

  return (
    <div className="max-w-2xl">
      <h1 className="text-[32px] font-semibold">Privacy and account</h1>

      <section className="panel mt-6 p-5">
        <h2 className="text-[17px] font-semibold">How staff know you</h2>
        <p className="mt-1 text-[14px] text-ink-soft">
          Until you share your identity on a case, every staff member sees only this name:
        </p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 font-display text-[18px] font-semibold text-white">
          <EyeOff className="h-4 w-4" aria-hidden /> {profile?.alias}
        </p>
      </section>

      <section className="panel mt-4 p-5">
        <h2 className="text-[17px] font-semibold">Keeping access to your cases</h2>
        {anonymous ? (
          <form onSubmit={submit} className="mt-2 space-y-4">
            <p className="text-[14px] text-ink-soft">
              You started anonymously, so your cases live in this browser. Add an email and password to sign in from anywhere. Your cases stay exactly as they
              are, and no staff member can ever see this email.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="e" className="label">
                  Email
                </label>
                <input id="e" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label htmlFor="p" className="label">
                  Password
                </label>
                <input id="p" type="password" minLength={6} required className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>
            <ErrorNote>{error}</ErrorNote>
            <button className="btn-primary" disabled={busy}>
              <Mail className="h-4 w-4" aria-hidden /> {busy ? "Adding…" : "Add email to my account"}
            </button>
          </form>
        ) : (
          <p className="mt-2 flex items-center gap-2 text-[14px] text-ink-soft">
            <CheckCircle2 className="h-4 w-4 text-haven" aria-hidden />
            You can sign in from any device with {user?.email ?? "your email"}. Staff can&rsquo;t see it.
          </p>
        )}
      </section>

      <section className="mt-4 rounded-lg bg-haven-wash p-5 text-[14px] text-ink-soft">
        <h2 className="text-[17px] font-semibold text-ink">What SafeCircle promises</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Your story is only readable by the wellbeing lead and the story-reading teams on your plan. SafeCircle AI reads it once to make your plan; it isn't used for anything else.</li>
          <li>Task-only teams never receive your story, only the task.</li>
          <li>These rules are enforced by the database itself, not just hidden on screen.</li>
          <li>You can see every time staff view your case.</li>
        </ul>
      </section>
    </div>
  );
}
