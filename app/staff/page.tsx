"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo, ErrorNote, friendlyAuthError } from "@/components/ui";
import { joinStaff, signIn } from "@/lib/data";
import { useAuth, homeFor } from "@/lib/auth";
import { CIRCLE, DeptId } from "@/lib/constants";
import { cx } from "@/lib/helpers";
import { DEMO_MODE, STAFF_CODE } from "@/lib/demo";

export default function Staff() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [tab, setTab] = useState<"signin" | "join">("signin");
  const [busy, setBusy] = useState(false);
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

  return (
    <div className="min-h-screen bg-ink">
      <header className="mx-auto max-w-5xl px-5 py-5">
        <Logo tone="light" />
      </header>
      <main className="mx-auto grid max-w-5xl gap-10 px-5 pb-16 pt-6 lg:grid-cols-[1fr_420px]">
        <div className="text-white lg:pt-10">
          <h1 className="text-[38px] font-semibold leading-tight text-white sm:text-[46px]">Staff workspace</h1>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-white/70">
            Circle Leads coordinate cases from start to finish. Departments receive clear action cards, never a student&rsquo;s private story.
          </p>
          <dl className="mt-8 grid max-w-md gap-4 text-[14px]">
            <div className="border-l-2 border-haven pl-4">
              <dt className="font-semibold text-white">Circle Lead</dt>
              <dd className="text-white/65">Sees the parts of a story a student allows, chats with them, sends action cards.</dd>
            </div>
            <div className="border-l-2 border-white/30 pl-4">
              <dt className="font-semibold text-white">Department</dt>
              <dd className="text-white/65">Sees only the tasks addressed to it, and marks them done.</dd>
            </div>
          </dl>
          {DEMO_MODE && <a href="/demo" className="mt-8 inline-flex items-center gap-2 rounded border border-white/25 px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-white/10">
            Just exploring? Enter any role with one click
          </a>}
        </div>

        <div className="rounded-xl bg-paper p-6">
          <div className="mb-5 grid grid-cols-2 rounded bg-mist p-1" role="tablist">
            {(["signin", "join"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => {
                  setTab(t);
                  setError("");
                }}
                className={cx("rounded-sm py-2 text-[14px] font-semibold", tab === t ? "bg-paper text-ink shadow-[0_1px_0_#DCE2DD]" : "text-ink-soft")}
              >
                {t === "signin" ? "Sign in" : "Create staff account"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {tab === "join" && (
              <div>
                <label htmlFor="name" className="label">
                  Your name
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
                          "flex cursor-pointer items-center gap-2 rounded border px-3 py-2.5 text-[14px] font-semibold",
                          role === r ? "border-haven bg-haven-wash text-haven-deep" : "border-line-strong text-ink-soft"
                        )}
                      >
                        <input type="radio" name="role" className="accent-haven" checked={role === r} onChange={() => setRole(r)} aria-label={r === "lead" ? "Circle Lead" : "Department"} />
                        {r === "lead" ? "Circle Lead" : "Department"}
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
                  <input id="code" required className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Given by your university" />
                  {DEMO_MODE && STAFF_CODE && (
                    <p className="mt-1.5 text-[12.5px] text-ink-faint">
                      Demo mode is on.{" "}
                      <button type="button" onClick={() => setCode(STAFF_CODE)} className="font-semibold text-haven hover:underline">
                        Fill in the demo code
                      </button>
                    </p>
                  )}
                </div>
              </>
            )}

            <ErrorNote>{error}</ErrorNote>
            <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
              {busy ? "Please wait…" : tab === "signin" ? "Sign in" : "Create staff account"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
