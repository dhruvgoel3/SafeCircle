"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Avatar, Logo, ErrorNote, friendlyAuthError } from "@/components/ui";
import { joinStaff, signIn } from "@/lib/data";
import { useAuth, homeFor } from "@/lib/auth";
import { CIRCLE, DeptId } from "@/lib/constants";
import { cx } from "@/lib/helpers";
import { DEMO_ACCOUNTS, DEMO_MODE, DemoKey, enterAs, STAFF_CODE } from "@/lib/demo";

export default function Staff() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [tab, setTab] = useState<"signin" | "join">("signin");
  const [busy, setBusy] = useState(false);
  const [entering, setEntering] = useState<DemoKey | null>(null);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"lead" | "dept">("lead");
  const [department, setDepartment] = useState<DeptId>("attendance");
  const [code, setCode] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    if (!loading && profile && !submitting.current) router.replace(homeFor(profile.role));
  }, [loading, profile, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    submitting.current = true;
    try {
      if (tab === "signin") {
        const r = await signIn(email.trim(), password);
        router.replace(homeFor(r));
      } else {
        await joinStaff({ name: name.trim(), email: email.trim(), password, role, department, code: code.trim() });
        router.replace(homeFor(role));
      }
    } catch (err: any) {
      submitting.current = false;
      setError(err?.code ? friendlyAuthError(err) : err?.message);
      setBusy(false);
    }
  }

  async function enter(k: DemoKey) {
    setError("");
    setEntering(k);
    submitting.current = true;
    try {
      router.replace(await enterAs(k));
    } catch (e: any) {
      submitting.current = false;
      setError(e?.message ?? "Couldn't sign in.");
      setEntering(null);
    }
  }

  const staff = DEMO_ACCOUNTS.filter((a) => a.role !== "student");

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="flex flex-col justify-between bg-forest px-8 py-8 text-white sm:px-12 lg:sticky lg:top-0 lg:h-screen">
        <Logo tone="light" />
        <div className="my-14">
          <h1 className="max-w-[12ch] text-[44px] text-white sm:text-[56px]">Staff workspace</h1>
          <p className="mt-5 max-w-[42ch] text-[16px] leading-relaxed text-white/70">
            SafeCircle AI turns each story into department tasks. Departments get clear tasks, never a student&rsquo;s private story. The wellbeing lead steps in where a person is needed.
          </p>
          <dl className="mt-10 space-y-5 text-[14.5px]">
            <div className="border-l-2 border-lime pl-4">
              <dt className="font-semibold text-white">Wellbeing lead</dt>
              <dd className="text-white/65">Reads the story the student allows, talks with them, sends action cards.</dd>
            </div>
            <div className="border-l-2 border-white/25 pl-4">
              <dt className="font-semibold text-white">Department</dt>
              <dd className="text-white/65">Sees only the tasks addressed to it, and marks them done.</dd>
            </div>
          </dl>
        </div>
        <Link href="/" className="text-[13.5px] text-white/60 hover:text-white">
          Back to SafeCircle
        </Link>
      </aside>

      <main className="px-6 py-12 sm:px-12 lg:py-16">
        <div className="mx-auto max-w-[520px]">
          <h2 className="display text-[32px]">{tab === "signin" ? "Sign in with your university account" : "Set up a staff account"}</h2>
          <p className="mt-2 text-ink-soft">{tab === "signin" ? "Use the work email your university gave you." : "You'll need the staff access code from your university's wellbeing office."}</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {tab === "join" && (
              <div>
                <label htmlFor="name" className="label">
                  Full name
                </label>
                <input id="name" required className="field" placeholder="e.g. Ms. Anjali Sharma" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            )}
            <div>
              <label htmlFor="email" className="label">
                Work email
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
                autoComplete={tab === "join" ? "new-password" : "current-password"}
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {tab === "join" && (
              <>
                <fieldset>
                  <legend className="label">Your role</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(["lead", "dept"] as const).map((r) => (
                      <label
                        key={r}
                        className={cx(
                          "flex cursor-pointer items-center gap-2 rounded border px-3.5 py-3 text-[14.5px] font-semibold",
                          role === r ? "border-ink bg-lime" : "border-line-strong"
                        )}
                      >
                        <input type="radio" name="role" className="accent-ink" checked={role === r} onChange={() => setRole(r)} aria-label={r === "lead" ? "Wellbeing lead" : "Department"} />
                        {r === "lead" ? "Wellbeing lead" : "Department"}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {role === "dept" && (
                  <div>
                    <label htmlFor="dept" className="label">
                      Department
                    </label>
                    <select id="dept" className="field" value={department} onChange={(e) => setDepartment(e.target.value as DeptId)}>
                      {CIRCLE.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor="code" className="label">
                    Staff access code
                  </label>
                  <input id="code" required className="field" value={code} onChange={(e) => setCode(e.target.value)} />
                  {DEMO_MODE && STAFF_CODE && (
                    <button type="button" onClick={() => setCode(STAFF_CODE)} className="link mt-2 text-[13px]">
                      Fill in the presentation code
                    </button>
                  )}
                </div>
              </>
            )}
            <ErrorNote>{error}</ErrorNote>
            <button type="submit" className="btn-primary w-full py-3.5" disabled={busy}>
              {busy ? "Please wait…" : tab === "signin" ? "Sign in" : "Create staff account"}
            </button>
          </form>
          <p className="mt-5 text-[14px] text-ink-soft">
            {tab === "signin" ? "New to SafeCircle? " : "Already have an account? "}
            <button
              className="link"
              onClick={() => {
                setTab(tab === "signin" ? "join" : "signin");
                setError("");
              }}
            >
              {tab === "signin" ? "Set up a staff account" : "Sign in"}
            </button>
          </p>

          {DEMO_MODE && (
            <section className="mt-14 border-t border-line pt-10" aria-labelledby="directory">
              <h3 id="directory" className="text-[20px] font-medium">
                Staff directory
              </h3>
              <p className="mt-1 text-[14px] text-ink-soft">Presentation mode is on. Choose a staff member to continue as them.</p>
              <ul className="mt-5 grid gap-px bg-line sm:grid-cols-2">
                {staff.map((a) => (
                  <li key={a.key}>
                    <button
                      onClick={() => enter(a.key)}
                      disabled={!!entering}
                      className="flex h-full w-full items-center gap-3 bg-white px-4 py-4 text-left hover:bg-paper disabled:opacity-60"
                    >
                      <Avatar name={a.person} tone={a.role === "lead" ? "lime" : "ink"} size={38} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-semibold">{a.person}</span>
                        <span className="block truncate text-[12.5px] text-ink-soft">{a.title}</span>
                      </span>
                      {entering === a.key && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
