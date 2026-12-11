"use client";

import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, FolderOpen, HeartPulse, MessageCircle, PenLine, ShieldAlert, UserCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { todayKey, useCheckins, useMyActions } from "@/lib/data";
import { useStudentData } from "@/lib/student-context";
import { PageHead } from "@/components/DashShell";
import { Spinner, Stat } from "@/components/ui";
import CaseRow from "@/components/CaseRow";
import Checkin from "@/components/Checkin";
import { CIRCLE, circleById } from "@/lib/constants";
import { cx, timeAgo, toDate } from "@/lib/helpers";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

interface Next {
  title: string;
  body: string;
  href: string;
  cta: string;
  icon: any;
}

export default function StudentOverview() {
  const { profile, user } = useAuth();
  const { cases, loading, inbox, unread } = useStudentData();
  const { items: actions } = useMyActions(profile?.uid);
  const { items: checkins } = useCheckins(profile?.uid);

  if (loading) return <Spinner />;

  const open = cases.filter((c) => c.status !== "resolved");
  const done = actions.filter((a) => a.status === "done").length;
  const checkedToday = checkins.some((c) => c.id === todayKey());
  const streak = (() => {
    const days = new Set(checkins.map((c) => c.id));
    let n = 0;
    const d = new Date();
    if (!days.has(todayKey(d))) d.setDate(d.getDate() - 1);
    while (days.has(todayKey(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  })();

  // The single most useful thing to do right now.
  const unreadCase = inbox.find((e) => e.unread > 0);
  const waiting = open.find((c) => !c.leadName);
  const needsReveal = open.find((c) => c.leadName && !c.revealed && CIRCLE.some((m) => m.needsIdentity && c.consent?.[m.id]));
  const next: Next = !cases.length
    ? { title: "Tell your story, once", body: "Write it the way it comes. Nobody sees anything until you choose your circle.", href: "/student/new", cta: "Start writing", icon: PenLine }
    : unreadCase
    ? {
        title: `${unreadCase.last?.senderName ?? "Your Circle Lead"} replied`,
        body: `“${(unreadCase.last?.text ?? "").slice(0, 120)}${(unreadCase.last?.text?.length ?? 0) > 120 ? "…" : ""}”`,
        href: "/student/messages",
        cta: "Read and reply",
        icon: MessageCircle,
      }
    : needsReveal
    ? {
        title: "Unlock attendance and tutor help",
        body: "Your circle includes teams that work with official records. They can act once you share your name and roll number on this case.",
        href: `/student/case/${needsReveal.id}?tab=identity`,
        cta: "Share when ready",
        icon: UserCheck,
      }
    : waiting
    ? {
        title: "A Circle Lead is on the way",
        body: "Your case is in the queue and a named person will reach you within 24 hours. Meanwhile, a two-minute breathing exercise can help.",
        href: "/student/help",
        cta: "Open self-care",
        icon: Bell,
      }
    : !checkedToday
    ? { title: "How are you today?", body: "One tap. Only your Circle Lead sees the trend.", href: "/student/checkin", cta: "Check in", icon: HeartPulse }
    : { title: "You're all caught up", body: "Every update on your cases is below. Your Circle Lead will message you if anything changes.", href: "/student/cases", cta: "See my cases", icon: CheckCircle2 };

  // A feed of what happened, newest first.
  const byId = new Map(cases.map((c) => [c.id, c]));
  const feed: { at: number; text: string; href: string; tone: "lime" | "ink" | "line" }[] = [];
  cases.forEach((c) => {
    feed.push({ at: toDate(c.createdAt)?.getTime() ?? 0, text: `You shared ${c.code} with your circle`, href: `/student/case/${c.id}`, tone: "line" });
    if (c.leadName) feed.push({ at: toDate(c.firstContactAt ?? c.updatedAt)?.getTime() ?? 0, text: `${c.leadName} became your Circle Lead`, href: `/student/case/${c.id}`, tone: "ink" });
  });
  actions.forEach((a) => {
    const dept = circleById(a.department)?.name;
    feed.push({ at: toDate(a.createdAt)?.getTime() ?? 0, text: `Task sent to ${dept}: ${a.title}`, href: `/student/case/${a.caseId}`, tone: "line" });
    if (a.status === "done") feed.push({ at: toDate(a.doneAt)?.getTime() ?? 0, text: `${dept} completed: ${a.title}`, href: `/student/case/${a.caseId}`, tone: "lime" });
  });
  inbox.forEach((e) => {
    if (e.last && e.last.from === "lead")
      feed.push({ at: e.last.at?.toMillis?.() ?? 0, text: `${e.last.senderName} wrote on ${byId.get(e.caseId)?.code}`, href: `/student/messages?case=${e.caseId}`, tone: "ink" });
  });
  feed.sort((a, b) => b.at - a.at);

  return (
    <div>
      <PageHead eyebrow={`${greeting()}, ${profile?.alias}`} title="Overview" help="Where your help has reached, and the one thing worth doing next." />

      {user?.isAnonymous && (
        <div className="mb-6 flex flex-col gap-3 border-l-2 border-amber bg-amber-soft px-5 py-4 animate-rise sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[14.5px] text-ink">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden />
            You&rsquo;re anonymous on this device only. Add an email to keep access if you switch phones. Staff still won&rsquo;t see it.
          </p>
          <Link href="/student/account" className="btn-quiet shrink-0 py-2">
            Add an email
          </Link>
        </div>
      )}

      {/* next step */}
      <Link href={next.href} className="group relative block overflow-hidden bg-lime p-7 animate-rise sm:p-9">
        <svg className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 animate-spin-slow opacity-30" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="96" fill="none" stroke="#11110D" strokeDasharray="3 7" />
          <circle cx="100" cy="100" r="60" fill="none" stroke="#11110D" strokeDasharray="2 6" />
        </svg>
        <p className="relative text-[13px] font-semibold tracking-airy">Your next step</p>
        <div className="relative mt-3 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[60ch]">
            <h2 className="flex items-center gap-3 text-[28px] font-light leading-tight sm:text-[34px]">
              <next.icon className="h-7 w-7 shrink-0" aria-hidden />
              {next.title}
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed">{next.body}</p>
          </div>
          <span className="btn-dark shrink-0">
            {next.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </Link>

      <dl className="stagger mt-px grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        <Stat label="Open cases" value={open.length} note={`${cases.length - open.length} resolved`} />
        <Stat label="Tasks done for you" value={done} note={`${actions.length - done} in progress`} />
        <Stat label="Unread messages" value={unread} note="From your Circle Lead" />
        <Stat label="Check-in streak" value={streak} note={streak === 1 ? "day" : "days in a row"} />
      </dl>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-labelledby="feed-title">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="feed-title" className="text-[20px] font-medium">
              Latest updates
            </h2>
            <Link href="/student/cases" className="link text-[14px]">
              All cases
            </Link>
          </div>
          {feed.length === 0 ? (
            <p className="mt-6 bg-paper p-6 text-[14.5px] text-ink-soft">Updates on your cases will appear here: when a Circle Lead picks up, when a task is done, when someone writes.</p>
          ) : (
            <ol className="stagger mt-5 border-l border-line pl-6">
              {feed.slice(0, 7).map((f, i) => (
                <li key={i} className="relative pb-6 last:pb-0">
                  <span
                    className={cx(
                      "absolute -left-[31px] top-1 h-3 w-3 rounded-full border",
                      f.tone === "lime" ? "border-ink bg-lime" : f.tone === "ink" ? "border-ink bg-ink" : "border-line-strong bg-white"
                    )}
                    aria-hidden
                  />
                  <Link href={f.href} className="group block">
                    <p className="text-[15px] group-hover:underline group-hover:underline-offset-4">{f.text}</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-faint">{timeAgo(new Date(f.at))}</p>
                  </Link>
                </li>
              ))}
            </ol>
          )}

          {open.length > 0 && (
            <div className="mt-10">
              <h2 className="text-[20px] font-medium">Open cases</h2>
              <ul className="stagger mt-4 space-y-px bg-line">
                {open.slice(0, 3).map((c) => (
                  <CaseRow key={c.id} c={c} unread={inbox.find((e) => e.caseId === c.id)?.unread ?? 0} />
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="space-y-6 lg:sticky lg:top-12">
          {profile && <Checkin uid={profile.uid} />}
          <div className="rounded-3xl bg-forest p-7 text-white animate-rise">
            <p className="text-[18px] font-medium text-white">Need someone right now?</p>
            <p className="mt-2 text-[14px] text-white/70">Free, and open day and night.</p>
            <ul className="mt-5 space-y-3 text-[14.5px]">
              {[
                ["Emergency", "112"],
                ["Tele-MANAS", "14416"],
                ["Anti-ragging", "1800-180-5522"],
              ].map(([n, num]) => (
                <li key={n} className="flex justify-between gap-3 border-t border-white/15 pt-3">
                  <span className="text-white/80">{n}</span>
                  <a className="font-semibold text-lime hover:underline" href={`tel:${num.replace(/-/g, "")}`}>
                    {num}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
