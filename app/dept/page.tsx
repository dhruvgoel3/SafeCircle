"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useDeptData } from "@/lib/dept-context";
import { isOverdue } from "@/lib/data";
import { circleById } from "@/lib/constants";
import { PageHead } from "@/components/DashShell";
import RoleIntro from "@/components/RoleIntro";
import { Spinner, Stat } from "@/components/ui";

export default function DeptOverview() {
  const { profile } = useAuth();
  const { tasks, progress, notices, loading } = useDeptData();
  if (loading) return <Spinner />;
  const m = circleById(profile?.department ?? "");
  const done = tasks.filter((a) => a.status === "done").length;
  const pending = tasks.filter((a) => a.status === "open").length;
  const total = tasks.filter((a) => a.status !== "done").length;
  const rate = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const fresh = tasks.filter((a) => a.status === "open" && !a.acceptedAt);
  const high = fresh.filter((a) => (a as any).priority === "high" || progress.find((p) => p.id === a.caseId)?.priority === "high").length;
  const late = tasks.filter(isOverdue).length;
  return (
    <div>
      <RoleIntro
        id={`dept2-${profile?.department}`}
        role="Department"
        title="SafeCircle AI sends your team tasks from student stories. Accept, work, close."
        steps={["New cases: accept a task to claim it, or flag it for a human.", "In progress: update the student, ask them questions, view other teams' progress.", "Mark done with a note. When every team is done, SafeCircle AI closes the story."]}
      />
      <PageHead eyebrow={profile?.name} title={m?.name ?? "Department"} help={m?.access === "story" ? "You may read a student's story when they allow it. Every view is logged." : "You get tasks, never the student's story."} />
      <dl className="stagger grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        <Stat label="Completed cases" value={done} />
        <Stat label="Pending cases" value={pending} note="New + in progress" />
        <Stat label="Total pending" value={total} note="Including waiting on others" />
        <Stat label="Completion rate" value={`${rate}%`} />
      </dl>
      <div className="mt-8 grid gap-px bg-line sm:grid-cols-3">
        <Link href="/dept/new" className="bg-paper p-6 hover:bg-[#efefea]">
          <p className="text-[30px] font-light">{fresh.length}</p>
          <p className="text-[14px] font-semibold">New cases to accept</p>
          {high > 0 && <p className="mt-1 text-[13px] font-semibold text-alarm">{high} high priority</p>}
        </Link>
        <Link href="/dept/progress" className="bg-paper p-6 hover:bg-[#efefea]">
          <p className="text-[30px] font-light">{late}</p>
          <p className="text-[14px] font-semibold">Overdue tasks</p>
          <p className="mt-1 text-[13px] text-ink-soft">Overdue tasks get an automatic reminder</p>
        </Link>
        <Link href="/dept/messages" className="bg-forest p-6 text-white">
          <p className="text-[30px] font-light">{notices.length}</p>
          <p className="text-[14px] font-semibold">Messages from SafeCircle AI</p>
        </Link>
      </div>
    </div>
  );
}
