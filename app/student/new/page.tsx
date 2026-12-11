"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarClock, PenLine } from "lucide-react";
import { CrisisPanel, ErrorNote } from "@/components/ui";
import { Analysing } from "@/components/PlanReview";
import { analyzeStory, createCaseV2, DailyLimitError, savePlan } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { useStudentData } from "@/lib/student-context";
import { cx, detectDanger, toDate } from "@/lib/helpers";

const STEPS = ["Your story", "SafeCircle AI plans it", "You check the plan"];
const LIMIT_H = 24;

export default function NewCase() {
  const router = useRouter();
  const { profile } = useAuth();
  const { cases } = useStudentData();
  const [story, setStory] = useState("");
  const [phase, setPhase] = useState<"write" | "analysing">("write");
  const [error, setError] = useState("");
  const [limited, setLimited] = useState(false);
  const danger = useMemo(() => detectDanger(story), [story]);

  const last = toDate(profile?.lastCaseAt)?.getTime();
  const nextAt = last ? last + LIMIT_H * 3600e3 : 0;
  const blocked = limited || (!!last && nextAt > Date.now());
  const latest = [...cases].sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))[0];

  async function send() {
    if (!profile) return;
    setError("");
    setPhase("analysing");
    const started = Date.now();
    try {
      const { id } = await createCaseV2({ uid: profile.uid, alias: profile.alias ?? "Student", story: story.trim() });
      try {
        const plan = await analyzeStory(story.trim());
        await savePlan(id, plan);
      } catch {
        // The case is safe; the case page retries the planner.
      }
      // Let the student see the steps; a plan that appears instantly feels less trustworthy.
      const wait = Math.max(0, 3300 - (Date.now() - started));
      setTimeout(() => router.replace(`/student/case/${id}`), wait);
    } catch (e: any) {
      setPhase("write");
      if (e instanceof DailyLimitError) setLimited(true);
      else setError(e?.message ?? "Couldn't send your story. Check your connection and try again.");
    }
  }

  if (phase === "analysing") return <Analysing />;

  return (
    <div className="mx-auto max-w-5xl animate-rise">
      <Link href="/student" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Overview
      </Link>

      <ol className="mt-8 grid grid-cols-3 gap-3" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === 0 ? "step" : undefined}>
            <div className={cx("h-[3px]", i === 0 ? "bg-lime" : "bg-line-strong")} />
            <p className={cx("mt-2.5 text-[13px] font-semibold tracking-airy", i === 0 ? "text-ink" : "text-ink-faint")}>
              {i + 1}. {s}
            </p>
          </li>
        ))}
      </ol>

      {blocked ? (
        <section className="mt-10 max-w-2xl">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-paper">
            <CalendarClock className="h-5 w-5" aria-hidden />
          </span>
          <h1 className="mt-6 text-[38px] sm:text-[46px]">You can open one new case a day</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-soft">
            This keeps the queue fair and fast for everyone. But you&rsquo;re never stuck: if something new happened, add it to your case and the same teams are updated
            straight away.
            {nextAt > Date.now() && (
              <> You can open a new case after {new Date(nextAt).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })}.</>
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {latest && (
              <Link href={`/student/case/${latest.id}?tab=add`} className="btn-primary">
                <PenLine className="h-4 w-4" aria-hidden /> Add to my case {latest.code}
              </Link>
            )}
            <Link href="/student/help" className="btn-ghost">
              Get help now
            </Link>
          </div>
          <div className="mt-10">
            <CrisisPanel compact />
          </div>
        </section>
      ) : (
        <section className="mt-10 animate-fade-in">
          <h1 className="text-[42px] sm:text-[54px]">What&rsquo;s going on?</h1>
          <p className="mt-3 max-w-[62ch] text-[16px] text-ink-soft">
            Write it the way it comes to you, once. SafeCircle AI reads it and suggests which teams can help and how. You check the plan before anyone sees a word.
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
              <p className="mt-2 text-[12.5px] text-ink-faint">{story.trim().length < 20 ? "A couple of sentences is enough to start." : "You can add anything you missed later."}</p>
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
          <div className="mt-4">
            <ErrorNote>{error}</ErrorNote>
          </div>
          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="text-[13.5px] text-ink-faint">Staff will know you as {profile?.alias}.</p>
            <button className="btn-primary px-7 py-3.5" disabled={story.trim().length < 20} onClick={send}>
              Plan my support
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
