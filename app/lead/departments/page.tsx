"use client";

import Link from "next/link";
import { BookOpen, ListChecks } from "lucide-react";
import { useLeadData } from "@/lib/lead-context";
import { PageHead } from "@/components/DashShell";
import { Spinner } from "@/components/ui";
import { CountUp } from "@/components/Motion";
import { CIRCLE } from "@/lib/constants";
import { cx, timeAgo, toDate } from "@/lib/helpers";

export default function Departments() {
  const { actions, loading } = useLeadData();
  if (loading) return <Spinner />;

  return (
    <div>
      <PageHead
        eyebrow="Departments"
        title="Who is acting on what"
        help="Every task SafeCircle AI or you created, grouped by team. Teams see only their own tasks, and task-only teams never see a story."
      />
      <div className="stagger grid gap-px bg-line md:grid-cols-2">
        {CIRCLE.map((m) => {
          const mine = actions.filter((a) => a.department === m.id);
          const open = mine.filter((a) => a.status === "open").sort((a, b) => (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0));
          const done = mine.filter((a) => a.status === "done").length;
          const waiting = mine.filter((a) => a.status === "blocked").length;
          
          return (
            <section key={m.id} className="bg-paper p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[22px] font-light">{m.name}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-soft">
                    {m.access === "story" ? <BookOpen className="h-3.5 w-3.5" aria-hidden /> : <ListChecks className="h-3.5 w-3.5" aria-hidden />}
                    {m.access === "story" ? "Can read stories when the student allows" : "Tasks only, never the story"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[34px] font-light leading-none">
                    <CountUp value={open.length} />
                  </p>
                  <p className="text-[12px] text-ink-faint">open</p>
                </div>
              </div>
              <div className="mt-5">
                <div className="flex justify-between text-[12.5px] text-ink-faint">
                  <span>{done} done · {waiting} waiting</span>
                  <span>{mine.filter((a) => a.status !== "cancelled").length ? Math.round((mine.filter((a) => a.status === "done").length / mine.filter((a) => a.status !== "cancelled").length) * 100) : 0}%</span>
                </div>
                <div className="mt-1 h-2 bg-white">
                  <div className="h-2 origin-left animate-grow-x bg-ink" style={{ width: `${mine.filter((a) => a.status !== "cancelled").length ? (mine.filter((a) => a.status === "done").length / mine.filter((a) => a.status !== "cancelled").length) * 100 : 0}%` }} />
                </div>
              </div>
              <ul className="mt-5 divide-y divide-line">
                {open.length === 0 && <li className="py-2 text-[13.5px] text-ink-faint">Nothing waiting.</li>}
                {open.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link href={`/lead/case/${a.caseId}`} className="group block py-2.5">
                      <p className="text-[14px] font-medium group-hover:underline group-hover:underline-offset-4">{a.title}</p>
                      <p className={cx("text-[12.5px] text-ink-faint")}>
                        {a.studentLabel}, sent {timeAgo(a.createdAt)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
