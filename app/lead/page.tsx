"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Inbox, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLeadData } from "@/lib/lead-context";
import { takeCase } from "@/lib/data";
import { PageHead } from "@/components/DashShell";
import RoleIntro from "@/components/RoleIntro";
import { Badge, Spinner, Stat } from "@/components/ui";
import { CIRCLE, TAGS, TagId, circleById } from "@/lib/constants";
import { cx, needsAttention, timeAgo, toDate } from "@/lib/helpers";

function hours(ms: number) {
  const h = ms / 3600e3;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h.toFixed(1)} h`;
}

export default function LeadOverview() {
  const { profile } = useAuth();
  const { cases, actions, loading } = useLeadData();
  if (loading || !profile) return <Spinner />;

  const first = profile.name?.replace(/^(Ms|Mr|Mrs|Dr|Prof)\.?\s+/, "").split(" ")[0];
  const open = cases.filter((c) => c.status !== "resolved");
  const mine = open.filter((c) => c.leadUid === profile.uid);
  const unassigned = open.filter((c) => !c.leadUid);
  const urgent = open.filter((c) => c.urgent);

  const needsYou = [...open]
    .filter((c) => c.urgent || !c.leadUid || needsAttention(c))
    .sort((a, b) => Number(b.urgent) - Number(a.urgent) || (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0))
    .slice(0, 5);

  const firstContacts = cases
    .map((c) => {
      const a = toDate(c.createdAt)?.getTime();
      const b = toDate(c.firstContactAt)?.getTime();
      return a && b && b >= a ? b - a : null;
    })
    .filter((x): x is number => x !== null);
  const avgFirst = firstContacts.length ? firstContacts.reduce((s, x) => s + x, 0) / firstContacts.length : null;

  const tagCounts = (Object.keys(TAGS) as TagId[])
    .map((t) => ({ t, n: open.filter((c) => c.tags?.includes(t)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxTag = Math.max(1, ...tagCounts.map((x) => x.n));

  const activity = [
    ...cases.map((c) => ({ at: toDate(c.createdAt)?.getTime() ?? 0, text: `${c.alias} shared a case`, sub: c.title, href: `/lead/case/${c.id}`, done: false })),
    ...actions
      .filter((a) => a.status === "done")
      .map((a) => ({ at: toDate(a.doneAt)?.getTime() ?? 0, text: `${circleById(a.department)?.name} completed a task`, sub: a.title, href: `/lead/case/${a.caseId}`, done: true })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);

  return (
    <div>
      <RoleIntro
        id="lead"
        role="Circle Lead"
        title="You own cases end to end and coordinate every department."
        steps={[
          "Pick up anything under “Needs you now”. Urgent and unassigned cases always come first.",
          "Talk with the student. They see your name; you see their alias until they choose to reveal.",
          "Send action cards to teams inside the student's circle. Resolve the case when every task is done.",
        ]}
      />
      <PageHead eyebrow={`Good to see you, ${first}`} title="Overview" help="What needs you now, and how the university is doing for students this week." />

      <dl className="stagger grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        <Stat label="Open cases" value={open.length} note={`${mine.length} are yours`} />
        <Stat label="Waiting for a lead" value={unassigned.length} note="Promise: within 24 hours" />
        <Stat label="Average first contact" value={avgFirst ? hours(avgFirst) : "–"} note="Story sent to first reply" />
        <Stat label="Urgent" value={urgent.length} tone={urgent.length ? "alarm" : undefined} note={`${open.filter(needsAttention).length} untouched for 48 h+`} />
      </dl>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="needs">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="needs" className="flex items-center gap-2 text-[20px] font-medium">
              <Sparkles className="h-5 w-5" aria-hidden /> Needs you now
            </h2>
            <Link href="/lead/cases" className="link text-[14px]">
              Full queue
            </Link>
          </div>
          {needsYou.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 bg-lime p-6 animate-pop">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
              <p className="text-[16px]">Nobody is waiting. Every open case has a Circle Lead.</p>
            </div>
          ) : (
            <ul className="stagger mt-4 space-y-px bg-line">
              {needsYou.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-4 bg-paper p-5 transition-colors hover:bg-[#efefea]">
                  <span
                    className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", c.urgent ? "bg-alarm text-white" : !c.leadUid ? "bg-lime" : "bg-amber-soft text-amber")}
                    aria-hidden
                  >
                    {c.urgent ? <AlertTriangle className="h-5 w-5" /> : !c.leadUid ? <Inbox className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                  </span>
                  <Link href={`/lead/case/${c.id}`} className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-semibold">{c.revealed && c.identity ? c.identity.name : c.alias}</span>
                      {c.urgent && <Badge tone="urgent">Urgent</Badge>}
                      {!c.leadUid && <Badge tone="good">New</Badge>}
                      {needsAttention(c) && <Badge tone="attention">48h+ untouched</Badge>}
                    </span>
                    <span className="mt-1 block truncate text-[14px] text-ink-soft">{c.title}</span>
                    <span className="block text-[12.5px] text-ink-faint">Shared {timeAgo(c.createdAt)}</span>
                  </Link>
                  {!c.leadUid ? (
                    <button onClick={() => takeCase(c.id, profile)} className="btn-primary px-4 py-2 text-[14px]">
                      Take case
                    </button>
                  ) : (
                    <Link href={`/lead/case/${c.id}`} className="btn-quiet px-4 py-2 text-[14px]">
                      Open
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}

          <h2 className="mt-12 text-[20px] font-medium">Recent activity</h2>
          <ol className="stagger mt-4 border-l border-line pl-6">
            {activity.map((a, i) => (
              <li key={i} className="relative pb-5 last:pb-0">
                <span className={cx("absolute -left-[31px] top-1 h-3 w-3 rounded-full border", a.done ? "border-ink bg-lime" : "border-ink bg-white")} aria-hidden />
                <Link href={a.href} className="group block">
                  <p className="text-[15px] font-medium group-hover:underline group-hover:underline-offset-4">{a.text}</p>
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
                const o = actions.filter((a) => a.department === m.id && a.status === "open").length;
                return (
                  <li key={m.id} className="flex items-center justify-between py-2.5 text-[13.5px]">
                    <span>{m.name}</span>
                    <span className={cx("chip", o ? "bg-lime" : "border border-line-strong text-ink-faint")}>{o} open</span>
                  </li>
                );
              })}
            </ul>
          </section>
          <Link href="/lead/cases" className="group flex items-center justify-between bg-forest p-6 text-white">
            <span>
              <span className="block text-[16px] font-medium">Open the case queue</span>
              <span className="block text-[13px] text-white/65">{open.length} open cases</span>
            </span>
            <ArrowRight className="h-5 w-5 text-lime transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </aside>
      </div>
    </div>
  );
}
