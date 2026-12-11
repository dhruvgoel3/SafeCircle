"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Flag, Hand, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useHumanQueue, useLeadData } from "@/lib/lead-context";
import { humanReasons, isOverdue, takeCase } from "@/lib/data";
import { REASON_ICON as ICON } from "@/components/ReasonIcon";
import { PageHead } from "@/components/DashShell";
import RoleIntro from "@/components/RoleIntro";
import { Badge, Spinner, Stat } from "@/components/ui";
import { CIRCLE, TAGS, TagId, circleById } from "@/lib/constants";
import { cx, timeAgo, toDate } from "@/lib/helpers";


export default function LeadOverview() {
  const { profile } = useAuth();
  const { cases, actions, loading } = useLeadData();
  const queue = useHumanQueue();
  if (loading || !profile) return <Spinner />;

  const first = profile.name?.replace(/^(Ms|Mr|Mrs|Dr|Prof)\.?\s+/, "").split(" ")[0];
  const open = cases.filter((c) => c.status !== "resolved");
  const handledByAi = open.filter((c) => humanReasons(c, actions).length === 0 && !c.leadUid).length;
  const live = actions.filter((a) => a.status === "open");
  const overdue = live.filter(isOverdue).length;
  const waiting = actions.filter((a) => a.status === "blocked").length;

  // Story to first task: how fast help actually starts.
  const starts = cases
    .filter((c) => c.plan)
    .map((c) => {
      const a = toDate(c.createdAt)?.getTime();
      const t = actions
        .filter((x) => x.caseId === c.id)
        .map((x) => toDate(x.createdAt)?.getTime() ?? Infinity)
        .sort((p, q) => p - q)[0];
      return a && t && t !== Infinity && t >= a ? t - a : null;
    })
    .filter((x): x is number => x !== null);
  const avgStart = starts.length ? starts.reduce((s, x) => s + x, 0) / starts.length : null;

  const tagCounts = (Object.keys(TAGS) as TagId[])
    .map((t) => ({ t, n: open.filter((c) => c.tags?.includes(t)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxTag = Math.max(1, ...tagCounts.map((x) => x.n));

  const activity = [
    ...cases.filter((c) => c.plan).map((c) => ({ at: toDate(c.confirmedAt ?? c.createdAt)?.getTime() ?? 0, text: `SafeCircle AI planned ${c.alias}'s case`, sub: c.summary ?? c.title, href: `/lead/case/${c.id}`, done: false })),
    ...actions
      .filter((a) => a.status === "done")
      .map((a) => ({ at: toDate(a.doneAt)?.getTime() ?? 0, text: `${circleById(a.department)?.name} completed a task`, sub: a.title, href: `/lead/case/${a.caseId}`, done: true })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);

  return (
    <div>
      <RoleIntro
        id="lead-ai"
        role="Wellbeing lead"
        title="SafeCircle AI coordinates the routine work. You step in where a person is needed."
        steps={[
          "The AI turns each story into department tasks, with dependencies, and sends them in parallel.",
          "Cases come to you only when they need a human: high risk, a department flag, an overdue task, or the student asks.",
          "Override anything: talk to the student, add or cancel tasks, open a blocked task, or resolve the case.",
        ]}
      />
      <PageHead eyebrow={`Good to see you, ${first}`} title="Overview" help="Only cases that need a person are listed first. Everything else is moving on its own." />

      <dl className="stagger grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        <Stat label="Needs a human" value={queue.length} tone={queue.length ? "alarm" : undefined} note="High risk, flags, overdue, requests" />
        <Stat label="Moving without you" value={handledByAi} note={`of ${open.length} open cases`} />
        <Stat label="Story to first task" value={avgStart === null ? "–" : avgStart < 60e3 ? "< 1 min" : `${Math.round(avgStart / 60e3)} min`} note="Used to be a 3-week wait" />
        <Stat label="Tasks in progress" value={live.length} note={`${waiting} waiting · ${overdue} overdue`} />
      </dl>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="needs">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="needs" className="flex items-center gap-2 text-[20px] font-medium">
              <Hand className="h-5 w-5" aria-hidden /> Needs a human
            </h2>
            <Link href="/lead/needs" className="link text-[14px]">
              See all
            </Link>
          </div>
          {queue.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 bg-lime p-6 animate-pop">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
              <p className="text-[16px]">Nothing needs you. Every case is moving.</p>
            </div>
          ) : (
            <ul className="stagger mt-4 space-y-px bg-line">
              {queue.slice(0, 6).map(({ c, reasons }) => {
                const high = reasons.includes("High risk");
                const Icon = ICON[reasons[0]] ?? AlertTriangle;
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-4 bg-paper p-5 transition-colors hover:bg-[#efefea]">
                    <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", high ? "bg-alarm text-white" : "bg-amber-soft text-amber")} aria-hidden>
                      <Icon className="h-5 w-5" />
                    </span>
                    <Link href={`/lead/case/${c.id}`} className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[16px] font-semibold">{c.revealed && c.identity ? c.identity.name : c.alias}</span>
                        {reasons.map((r) => (
                          <Badge key={r} tone={r === "High risk" ? "urgent" : "attention"}>
                            {r}
                          </Badge>
                        ))}
                      </span>
                      <span className="mt-1 block truncate text-[14px] text-ink-soft">{c.title}</span>
                      <span className="block text-[12.5px] text-ink-faint">
                        Shared {timeAgo(c.createdAt)}
                        {c.leadName ? ` · with ${c.leadName}` : ""}
                      </span>
                    </Link>
                    {!c.leadUid ? (
                      <button onClick={() => takeCase(c.id, profile)} className="btn-primary px-4 py-2 text-[14px]">
                        Step in
                      </button>
                    ) : (
                      <Link href={`/lead/case/${c.id}`} className="btn-quiet px-4 py-2 text-[14px]">
                        Open
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <h2 className="mt-12 text-[20px] font-medium">Recent activity</h2>
          <ol className="stagger mt-4 border-l border-line pl-6">
            {activity.map((a, i) => (
              <li key={i} className="relative pb-5 last:pb-0">
                <span className={cx("absolute -left-[31px] top-1 h-3 w-3 rounded-full border", a.done ? "border-ink bg-lime" : "border-ink bg-white")} aria-hidden />
                <Link href={a.href} className="group block">
                  <p className="flex items-center gap-1.5 text-[15px] font-medium group-hover:underline group-hover:underline-offset-4">
                    {!a.done && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
                    {a.text}
                  </p>
                  <p className="truncate text-[13.5px] text-ink-soft">{a.sub}</p>
                  <p className="text-[12px] text-ink-faint">{timeAgo(new Date(a.at))}</p>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-px bg-line lg:sticky lg:top-12">
          <section className="bg-paper p-6" aria-labelledby="facing">
            <h2 id="facing" className="text-[16px] font-semibold">
              What students are facing
            </h2>
            <p className="text-[13px] text-ink-faint">Open cases by topic</p>
            <ul className="mt-4 space-y-3">
              {tagCounts.map(({ t, n }, i) => (
                <li key={t} className="text-[13.5px]">
                  <div className="flex justify-between">
                    <span>{TAGS[t].label}</span>
                    <span className="font-semibold">{n}</span>
                  </div>
                  <div className="mt-1 h-2 bg-white">
                    <div className="h-2 origin-left animate-grow-x bg-ink" style={{ width: `${(n / maxTag) * 100}%`, animationDelay: `${i * 80}ms` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="bg-paper p-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[16px] font-semibold">Departments</h2>
              <Link href="/lead/departments" className="link text-[13px]">
                Details
              </Link>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {CIRCLE.map((m) => {
                const mine = actions.filter((a) => a.department === m.id);
                const o = mine.filter((a) => a.status === "open").length;
                const late = mine.filter(isOverdue).length;
                return (
                  <li key={m.id} className="flex items-center justify-between gap-2 py-2.5 text-[13.5px]">
                    <span>{m.name}</span>
                    <span className="flex gap-1.5">
                      {late > 0 && <span className="chip bg-alarm text-white">{late} late</span>}
                      <span className={cx("chip", o ? "bg-lime" : "border border-line-strong text-ink-faint")}>{o} open</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          <Link href="/lead/cases" className="group flex items-center justify-between bg-forest p-6 text-white">
            <span>
              <span className="block text-[16px] font-medium">All cases</span>
              <span className="block text-[13px] text-white/65">{open.length} open, {handledByAi} moving without you</span>
            </span>
            <ArrowRight className="h-5 w-5 text-lime transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </aside>
      </div>
    </div>
  );
}
