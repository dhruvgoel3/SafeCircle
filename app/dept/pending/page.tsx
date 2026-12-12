"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useDeptData } from "@/lib/dept-context";
import { circleById } from "@/lib/constants";
import { PageHead } from "@/components/DashShell";
import { Badge, Empty } from "@/components/ui";
import ViewProgress, { ProgressBar, progressOf } from "@/components/ViewProgress";

/** Every open story this department is part of, including ones it already finished. */
export default function GeneralPending() {
  const { profile } = useAuth();
  const { progress } = useDeptData();
  const dept = profile?.department ?? "";
  const open = progress.filter((p) => !p.closed);
  return (
    <div>
      <PageHead eyebrow="General pending" title="Open stories your team is part of" help="Including stories where you've finished but another department is still working, so SafeCircle AI can't close them yet." />
      {open.length === 0 ? (
        <Empty title="Nothing pending" body="Every story your team is part of is closed." />
      ) : (
        <ul className="space-y-px bg-line">
          {open.map((p) => {
            const { items } = progressOf(p);
            const mineDone = items.filter((i) => i.dept === dept).every((i) => i.status === "done");
            const waitingOn = Array.from(new Set(items.filter((i) => i.status !== "done").map((i) => circleById(i.dept)?.name))).join(", ");
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-4 bg-paper p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/dept/story/${p.id}`} className="text-[16px] font-semibold underline underline-offset-4">
                      Story {p.code}
                    </Link>
                    {p.priority === "high" && <Badge tone="urgent">High priority</Badge>}
                    {mineDone ? <Badge tone="good">Your part is done</Badge> : <Badge tone="attention">Your task is open</Badge>}
                  </div>
                  <p className="mt-1 text-[13.5px] text-ink-soft">Waiting on: {waitingOn || "nobody"}</p>
                  <div className="mt-2">
                    <ProgressBar p={p} />
                  </div>
                </div>
                <ViewProgress p={p} myDept={dept} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
