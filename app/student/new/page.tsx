"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen, ListChecks, Lock } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import { CrisisPanel, ErrorNote, TagChip } from "@/components/ui";
import { CIRCLE, DeptId, TAGS, TagId } from "@/lib/constants";
import { createCase } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { cx, detectDanger, detectTags } from "@/lib/helpers";
import type { Consent } from "@/lib/types";

const STEPS = ["Your story", "Your circle", "Check and send"];
const EMPTY: Consent = { counselling: false, anti_ragging: false, attendance: false, academics: false, hostel: false };

export default function NewCase() {
  const router = useRouter();
  const { profile } = useAuth();
  const [step, setStep] = useState(0);
  const [story, setStory] = useState("");
  const [manualTags, setManualTags] = useState<Record<string, boolean>>({});
  const [consent, setConsent] = useState<Consent>(EMPTY);
  const [touchedCircle, setTouchedCircle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const detected = useMemo(() => detectTags(story), [story]);
  const danger = useMemo(() => detectDanger(story), [story]);
  const tags = (Object.keys(TAGS) as TagId[]).filter((t) => (t in manualTags ? manualTags[t] : detected.includes(t)));

  function suggestCircle() {
    if (touchedCircle) return;
    const next: Consent = { ...EMPTY, counselling: true };
    tags.forEach((t) => (next[TAGS[t].suggests] = true));
    setConsent(next);
  }

  function toggle(id: DeptId) {
    setTouchedCircle(true);
    setConsent((c) => ({ ...c, [id]: !c[id] }));
  }

  async function send() {
    if (!profile) return;
    setBusy(true);
    setError("");
    try {
      const { id } = await createCase({ uid: profile.uid, alias: profile.alias ?? "Student", story: story.trim(), tags, urgent: danger, consent });
      router.replace(`/student/case/${id}?welcome=1`);
    } catch (e: any) {
      setError(e?.message ?? "Couldn't send your case. Check your connection and try again.");
      setBusy(false);
    }
  }

  const inCircle = CIRCLE.filter((m) => consent[m.id]);

  return (
    <div className="mx-auto max-w-5xl animate-rise">
      <Link href="/student" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Overview
      </Link>

      {/* progress */}
      <ol className="mt-8 grid grid-cols-3 gap-3" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}>
            <div className={cx("h-[3px]", i < step ? "bg-ink" : i === step ? "bg-lime" : "bg-line-strong")} />
            <p className={cx("mt-2.5 text-[13px] font-semibold tracking-airy", i === step ? "text-ink" : "text-ink-faint")}>
              {i + 1}. {s}
            </p>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="mt-10 animate-fade-in">
          <h1 className="text-[42px] sm:text-[54px]">What&rsquo;s going on?</h1>
          <p className="mt-3 max-w-[60ch] text-[16px] text-ink-soft">
            Write it the way it comes to you. You only have to tell this once. Nobody sees it until you choose your circle in the next step.
          </p>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_260px]">
            <div>
              <label htmlFor="story" className="sr-only">
                Your story
              </label>
              <textarea
                id="story"
                value={story}
                onChange={(e) => setStory(e.target.value)}
                rows={11}
                autoFocus
                placeholder="For example: Some seniors in my hostel have been ragging me for a few weeks. I've started skipping morning classes to avoid them and now I have an attendance warning…"
                className="field min-h-[260px] resize-y p-5 text-[17px] leading-relaxed"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-ink-soft">This involves:</span>
                {(Object.keys(TAGS) as TagId[]).map((t) => (
                  <TagChip key={t} id={t} active={tags.includes(t)} onClick={() => setManualTags((m) => ({ ...m, [t]: !tags.includes(t) }))} />
                ))}
              </div>
              <p className="mt-1.5 text-[12.5px] text-ink-faint">We pick these up from your words. Tap to fix anything we got wrong.</p>
              {danger && (
                <div className="mt-5">
                  <CrisisPanel />
                </div>
              )}
            </div>
            <aside className="bg-paper p-6 text-[14.5px]">
              <p className="font-semibold">If you&rsquo;re not sure what to write</p>
              <ul className="mt-3 space-y-3 text-ink-soft">
                <li>What has been happening?</li>
                <li>How is it affecting your classes, sleep or hostel life?</li>
                <li>What would make the next week easier?</li>
              </ul>
            </aside>
          </div>
          <div className="mt-8 flex justify-end">
            <button
              className="btn-primary px-7 py-3.5"
              disabled={story.trim().length < 20}
              onClick={() => {
                suggestCircle();
                setStep(1);
              }}
            >
              Next: choose your circle
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="mt-10 animate-fade-in">
          <h1 className="text-[42px] sm:text-[54px]">Who&rsquo;s in your circle?</h1>
          <p className="mt-3 max-w-[62ch] text-[16px] text-ink-soft">
            We suggested a circle from what you wrote. Tap anyone to add or remove them. You can change this any time from your case page.
          </p>
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[420px_1fr]">
            <div className="panel flex justify-center p-6 lg:sticky lg:top-12">
              <CircleViz consent={consent} onToggle={toggle} />
            </div>
            <div>
              <div className="mb-3 flex items-start gap-3 bg-forest p-5 text-white">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime text-[11px] font-bold text-ink">CL</span>
                <p className="text-[14.5px] text-white/80">
                  <span className="font-semibold text-white">Your Circle Lead is always in.</span> One trained staff member who reads your story, talks with you
                  and coordinates everyone else.
                </p>
              </div>
              <ul className="space-y-2">
                {CIRCLE.map((m) => {
                  const on = consent[m.id];
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        onClick={() => toggle(m.id)}
                        className={cx(
                          "flex w-full items-start gap-4 border p-5 text-left transition-colors",
                          on ? "border-ink bg-white" : "border-transparent bg-paper hover:border-line-strong"
                        )}
                      >
                        <span className={cx("mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors", on ? "border-ink bg-ink" : "border-line-strong bg-white")} aria-hidden>
                          <span className={cx("h-[18px] w-[18px] rounded-full transition-transform", on ? "translate-x-5 bg-lime" : "bg-ink/25")} />
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-[16px] font-semibold">{m.name}</span>
                            {m.access === "story" ? (
                              <span className="chip bg-lime text-ink">
                                <BookOpen className="h-3 w-3" aria-hidden /> Can read your story
                              </span>
                            ) : (
                              <span className="chip border border-line-strong bg-white text-ink-soft">
                                <ListChecks className="h-3 w-3" aria-hidden /> Gets tasks only
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block text-[13.5px] text-ink-soft">{m.sees}</span>
                          {m.needsIdentity && <span className="mt-1 block text-[12.5px] text-ink-faint">Their tasks start once you share your name and roll number.</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <div className="mt-8 flex justify-between">
            <button className="btn-ghost" onClick={() => setStep(0)}>
              Back
            </button>
            <button className="btn-primary px-7 py-3.5" onClick={() => setStep(2)}>
              Next: check and send
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="mt-10 animate-fade-in">
          <h1 className="text-[42px] sm:text-[54px]">Check and send</h1>
          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="panel p-7">
              <h2 className="eyebrow">Your story</h2>
              <p className="mt-3 whitespace-pre-wrap text-[18px] font-light leading-relaxed">{story.trim()}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <TagChip key={t} id={t} />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div className="panel p-6">
                <h2 className="eyebrow">Your circle</h2>
                <ul className="mt-3 space-y-2 text-[14.5px]">
                  <li className="font-semibold">Circle Lead</li>
                  {inCircle.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2">
                      <span>{m.name}</span>
                      <span className="text-[12px] text-ink-faint">{m.access === "story" ? "reads story" : "tasks only"}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-ink p-6 text-white">
                <p className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4" aria-hidden /> You stay as {profile?.alias}
                </p>
                <p className="mt-1.5 text-[13.5px] text-white/70">Your name stays sealed. You can choose to share it later from your case page.</p>
              </div>
            </div>
          </div>
          {danger && (
            <div className="mt-5">
              <CrisisPanel compact />
            </div>
          )}
          <div className="mt-4">
            <ErrorNote>{error}</ErrorNote>
          </div>
          <div className="mt-8 flex justify-between">
            <button className="btn-ghost" onClick={() => setStep(1)}>
              Back
            </button>
            <button className="btn-primary px-7 py-3.5" disabled={busy} onClick={send}>
              {busy ? "Sending…" : "Send to my Circle Lead"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
