"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, BookOpen, Check, Clock, Fingerprint, ListChecks, Sparkles, UserRound } from "lucide-react";
import { circleById } from "@/lib/constants";
import { analyzeStory, confirmPlan, readStory, revealIdentity, savePlan } from "@/lib/data";
import { catalogByKind, Plan, previewTask, removalWarning } from "@/lib/plan";
import type { CaseDoc, Profile } from "@/lib/types";
import { cx } from "@/lib/helpers";
import { CrisisPanel, ErrorNote } from "@/components/ui";

const LINES = ["Reading your story", "Finding the teams that can help", "Working out what can start right now"];

/** Shown while the planner reads the story. Each line ticks off as it goes. */
export function Analysing({ doneAll = false }: { doneAll?: boolean }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, LINES.length - 1)), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mx-auto max-w-xl py-16 text-center animate-fade-in" role="status" aria-live="polite">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lime">
        <Sparkles className="h-7 w-7 animate-[spin_3s_linear_infinite]" aria-hidden />
      </span>
      <h1 className="mt-8 text-[36px] sm:text-[44px]">Turning your story into a plan</h1>
      <p className="mt-3 text-[15.5px] text-ink-soft">Nobody has seen your story yet. You&rsquo;ll check the plan before anything is sent.</p>
      <ul className="mx-auto mt-10 max-w-sm space-y-3 text-left">
        {LINES.map((l, i) => {
          const done = doneAll || i < step;
          const active = !doneAll && i === step;
          return (
            <li key={l} className={cx("flex items-center gap-3 text-[15px] transition-opacity", i > step && !doneAll ? "opacity-35" : "opacity-100")}>
              <span className={cx("flex h-6 w-6 items-center justify-center rounded-full border", done ? "border-ink bg-ink text-lime" : "border-line-strong")}>
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : active ? <span className="h-2 w-2 animate-pulse rounded-full bg-ink" /> : null}
              </span>
              {l}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Makes sure a case has a plan: runs the planner if the student left mid-way. */
export function useEnsurePlan(c: CaseDoc | null) {
  const [error, setError] = useState("");
  useEffect(() => {
    if (!c || c.planStatus !== "analysing" || c.plan) return;
    let stop = false;
    (async () => {
      try {
        const story = await readStory(c.id);
        const plan = await analyzeStory(story);
        if (!stop) await savePlan(c.id, plan);
      } catch (e: any) {
        if (!stop) setError(e?.message ?? "The planner couldn't be reached.");
      }
    })();
    return () => {
      stop = true;
    };
  }, [c?.id, c?.planStatus, c?.plan]); // eslint-disable-line react-hooks/exhaustive-deps
  return error;
}

/**
 * The moment of control: the student sees every team the AI chose, why, and how each task will start,
 * and can remove any team before anything is sent.
 */
export default function PlanReview({ c, profile, onDone }: { c: CaseDoc; profile: Profile; onDone?: () => void }) {
  const plan = c.plan as Plan;
  const [removed, setRemoved] = useState<string[]>([]);
  const canShare = !!(profile.name && profile.roll);
  const [share, setShare] = useState(canShare);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const kept = new Set(plan.departments.map((d) => d.dept).filter((d) => !removed.includes(d)));
  const shared = c.revealed || (canShare && share);
  const needsIdentity = plan.departments.some((d) => kept.has(d.dept) && circleById(d.dept)?.needsIdentity);
  const taskCount = plan.departments.filter((d) => kept.has(d.dept)).reduce((s, d) => s + d.tasks.length, 0);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      let next = c;
      if (!c.revealed && canShare && share && needsIdentity) {
        const identity = { name: profile.name!, roll: profile.roll!, program: profile.program ?? "" };
        await revealIdentity(c.id, identity);
        next = { ...c, revealed: true, identity };
      }
      await confirmPlan(next, plan, removed);
      onDone?.();
    } catch (e: any) {
      setError(e?.message ?? "Couldn't start your plan. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <p className="flex items-center gap-2 text-[13px] font-semibold tracking-airy text-ink-soft">
        <Sparkles className="h-4 w-4" aria-hidden /> Planned by SafeCircle AI{plan.engine === "rules" ? " (offline planner)" : ""}
      </p>
      <h1 className="mt-3 text-[38px] leading-tight sm:text-[48px]">Here&rsquo;s your plan</h1>
      <p className="mt-4 max-w-[64ch] text-[17px] leading-relaxed text-ink-soft">{plan.summary}</p>

      {plan.risk === "high" && (
        <div className="mt-6 space-y-3">
          <div className="flex items-start gap-3 bg-forest p-5 text-white">
            <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-lime" aria-hidden />
            <p className="text-[14.5px] text-white/85">
              <span className="font-semibold text-white">A human wellbeing lead has been alerted.</span> Your case is at the front of the queue, and they&rsquo;ll message you here.
            </p>
          </div>
          <CrisisPanel compact />
        </div>
      )}

      <ul className="stagger mt-8 space-y-3">
        {plan.departments.map((d) => {
          const m = circleById(d.dept)!;
          const on = kept.has(d.dept);
          const warn = !on ? removalWarning(plan, d.dept) : null;
          return (
            <li key={d.dept} className={cx("border p-6 transition-colors", on ? "border-ink bg-white" : "border-transparent bg-paper")}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-[62ch]">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className={cx("text-[20px] font-medium", !on && "text-ink-faint line-through decoration-1")}>{m.name}</h2>
                    {m.access === "story" ? (
                      <span className="chip bg-lime text-ink">
                        <BookOpen className="h-3 w-3" aria-hidden /> Reads your story
                      </span>
                    ) : (
                      <span className="chip border border-line-strong bg-white text-ink-soft">
                        <ListChecks className="h-3 w-3" aria-hidden /> Gets a task only
                      </span>
                    )}
                  </div>
                  <p className={cx("mt-2 text-[15px] leading-relaxed", on ? "text-ink" : "text-ink-faint")}>{d.reason}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`Include ${m.name}`}
                  onClick={() => setRemoved((r) => (on ? [...r, d.dept] : r.filter((x) => x !== d.dept)))}
                  className="flex items-center gap-2.5 text-[13.5px] font-semibold"
                >
                  <span className={cx("flex h-6 w-11 items-center rounded-full border p-0.5 transition-colors", on ? "border-ink bg-ink" : "border-line-strong bg-white")} aria-hidden>
                    <span className={cx("h-[18px] w-[18px] rounded-full transition-transform", on ? "translate-x-5 bg-lime" : "bg-ink/25")} />
                  </span>
                  {on ? "Included" : "Removed"}
                </button>
              </div>

              {on && (
                <ul className="mt-5 space-y-2 border-t border-line pt-4">
                  {d.tasks.map((t) => {
                    const p = previewTask(plan, t.kind, d.dept, kept, shared);
                    return (
                      <li key={t.kind} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[14.5px]">
                        <span className="font-medium">{catalogByKind(t.kind)?.title}</span>
                        {p.state === "now" && (
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest-grove">
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden /> Starts now
                          </span>
                        )}
                        {p.state === "waits" && (
                          <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-soft" title={p.why}>
                            <Clock className="h-3.5 w-3.5" aria-hidden /> Starts after &ldquo;{p.on}&rdquo;
                          </span>
                        )}
                        {p.state === "identity" && (
                          <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-soft">
                            <Fingerprint className="h-3.5 w-3.5" aria-hidden /> Starts when you share your roll number
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {warn && (
                <p className="mt-4 flex items-start gap-2 bg-amber-soft px-4 py-3 text-[13.5px] text-ink">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden /> {warn}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {needsIdentity && !c.revealed && (
        <div className="mt-6 bg-paper p-6">
          {canShare ? (
            <label className="flex items-start gap-3 text-[14.5px]">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={share} onChange={(e) => setShare(e.target.checked)} aria-label="Share my name and roll number with record teams" />
              <span>
                <span className="font-semibold">Share my name and roll number ({profile.roll}) with the record teams above</span>
                <span className="mt-1 block text-ink-soft">They see only your name, roll number and the task, never your story. Untick to stay anonymous; their tasks will wait.</span>
              </span>
            </label>
          ) : (
            <p className="flex items-start gap-3 text-[14.5px] text-ink-soft">
              <Fingerprint className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden />
              <span>
                <span className="font-semibold text-ink">You&rsquo;re anonymous.</span> Teams that work with official records will wait until you choose to share your roll number from your case page. Everything else starts now.
              </span>
            </p>
          )}
        </div>
      )}

      <div className="mt-6">
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="mt-8 flex flex-col-reverse gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13.5px] text-ink-faint">Nothing is sent until you start the plan. You can add more to your story later.</p>
        <button className="btn-primary px-7 py-3.5" disabled={busy || kept.size === 0} onClick={confirm}>
          {busy ? "Starting…" : kept.size === 0 ? "Keep at least one team" : `Start my plan: ${taskCount} task${taskCount === 1 ? "" : "s"}`}
        </button>
      </div>
    </div>
  );
}
