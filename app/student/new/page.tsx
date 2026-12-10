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
    <div className="mx-auto max-w-4xl">
      <Link href="/student" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Your cases
      </Link>

      {/* progress */}
      <ol className="mt-6 grid grid-cols-3 gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}>
            <div className={cx("h-1 rounded-full", i <= step ? "bg-haven" : "bg-line-strong")} />
            <p className={cx("mt-2 text-[13px] font-semibold", i === step ? "text-ink" : "text-ink-faint")}>
              {i + 1}. {s}
            </p>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="mt-8 animate-fade-in">
          <h1 className="text-[32px] font-semibold leading-tight sm:text-[38px]">What&rsquo;s going on?</h1>
          <p className="mt-2 max-w-[60ch] text-ink-soft">
            Write it the way it comes to you. You only have to tell this once. Nobody sees it until you choose your circle in the next step.
          </p>
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_240px]">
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
                className="field resize-y text-[16px] leading-relaxed"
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
            <aside className="rounded-lg border border-line bg-haven-wash p-4 text-[14px]">
              <p className="font-semibold text-haven-deep">If you&rsquo;re not sure what to write</p>
              <ul className="mt-2 space-y-2 text-ink-soft">
                <li>What has been happening?</li>
                <li>How is it affecting your classes, sleep or hostel life?</li>
                <li>What would make the next week easier?</li>
              </ul>
            </aside>
          </div>
          <div className="mt-8 flex justify-end">
            <button
              className="btn-primary px-6 py-3"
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
        <section className="mt-8 animate-fade-in">
          <h1 className="text-[32px] font-semibold leading-tight sm:text-[38px]">Who&rsquo;s in your circle?</h1>
          <p className="mt-2 max-w-[62ch] text-ink-soft">
            We suggested a circle from what you wrote. Tap anyone to add or remove them. You can change this any time from your case page.
          </p>
          <div className="mt-6 grid items-start gap-8 lg:grid-cols-[400px_1fr]">
            <div className="panel flex justify-center p-4">
              <CircleViz consent={consent} onToggle={toggle} />
            </div>
            <div>
              <div className="mb-3 flex items-start gap-3 rounded-lg border border-slateblue/20 bg-slateblue-soft p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slateblue text-[11px] font-bold text-white">CL</span>
                <p className="text-[14px] text-ink">
                  <span className="font-semibold">Your Circle Lead is always in.</span> One trained staff member who reads your story, talks with you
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
                          "flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                          on ? "border-haven bg-paper" : "border-line bg-paper/60 hover:border-line-strong"
                        )}
                      >
                        <span className={cx("mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors", on ? "bg-haven" : "bg-line-strong")} aria-hidden>
                          <span className={cx("h-5 w-5 rounded-full bg-white transition-transform", on && "translate-x-5")} />
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-semibold">{m.name}</span>
                            {m.access === "story" ? (
                              <span className="chip bg-amber-soft text-amber">
                                <BookOpen className="h-3 w-3" aria-hidden /> Can read your story
                              </span>
                            ) : (
                              <span className="chip bg-mist text-ink-soft">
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
            <button className="btn-primary px-6 py-3" onClick={() => setStep(2)}>
              Next: check and send
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="mt-8 animate-fade-in">
          <h1 className="text-[32px] font-semibold leading-tight sm:text-[38px]">Check and send</h1>
          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="panel p-5">
              <h2 className="text-[15px] font-semibold text-ink-soft">Your story</h2>
              <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{story.trim()}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <TagChip key={t} id={t} />
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div className="panel p-5">
                <h2 className="text-[15px] font-semibold text-ink-soft">Your circle</h2>
                <ul className="mt-2 space-y-1.5 text-[14px]">
                  <li className="font-semibold">Circle Lead</li>
                  {inCircle.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2">
                      <span>{m.name}</span>
                      <span className="text-[12px] text-ink-faint">{m.access === "story" ? "reads story" : "tasks only"}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-ink p-5 text-white">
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
            <button className="btn-primary px-6 py-3" disabled={busy} onClick={send}>
              {busy ? "Sending…" : "Send to my Circle Lead"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
