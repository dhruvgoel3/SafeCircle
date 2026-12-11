"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useHumanQueue, useLeadData } from "@/lib/lead-context";
import { isOverdue, takeCase } from "@/lib/data";
import { PageHead } from "@/components/DashShell";
import { Badge, Spinner } from "@/components/ui";
import { REASON_ICON } from "@/components/ReasonIcon";
import { circleById } from "@/lib/constants";
import { cx, timeAgo } from "@/lib/helpers";

export default function NeedsHuman() {
  const { profile } = useAuth();
  const { actions, loading } = useLeadData();
  const queue = useHumanQueue();
  if (loading || !profile) return <Spinner />;

  return (
    <div>
      <PageHead
        eyebrow="Needs a human"
        title="Where a person makes the difference"
        help="SafeCircle AI escalates a case here when it's high risk, a department flags a problem, a task passes its deadline, or the student asks for a person."
      />
      {queue.length === 0 ? (
        <div className="flex items-center gap-3 bg-lime p-6 animate-pop">
          <CheckCircle2 className="h-6 w-6" aria-hidden />
          <p className="text-[16px]">Nothing needs you right now.</p>
        </div>
      ) : (
        <ul className="stagger space-y-px bg-line">
          {queue.map(({ c, reasons }) => {
            const flags = actions.filter((a) => a.caseId === c.id && a.flagged && a.status !== "cancelled");
            const late = actions.filter((a) => a.caseId === c.id && isOverdue(a));
            const high = reasons.includes("High risk");
            const Icon = REASON_ICON[reasons[0]];
            return (
              <li key={c.id} className="bg-paper p-6">
                <div className="flex flex-wrap items-start gap-4">
                  <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", high ? "bg-alarm text-white" : "bg-amber-soft text-amber")} aria-hidden>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[17px] font-semibold">{c.revealed && c.identity ? c.identity.name : c.alias}</span>
                      <span className="text-[13px] text-ink-faint">{c.code}</span>
                      {reasons.map((r) => (
                        <Badge key={r} tone={r === "High risk" ? "urgent" : "attention"}>
                          {r}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-1 text-[15px]">{c.title}</p>
                    {high && c.riskReason && <p className="mt-1 text-[13.5px] text-alarm">AI: {c.riskReason}</p>}
                    <ul className="mt-3 space-y-1 text-[13.5px] text-ink-soft">
                      {flags.map((a) => (
                        <li key={a.id}>
                          <span className="font-semibold text-ink">{circleById(a.department)?.name} flagged:</span> &ldquo;{a.flagReason}&rdquo;
                        </li>
                      ))}
                      {late.map((a) => (
                        <li key={a.id}>
                          <span className="font-semibold text-ink">Overdue:</span> {circleById(a.department)?.name}, {a.title}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[12.5px] text-ink-faint">
                      Shared {timeAgo(c.createdAt)}
                      {c.leadName ? ` · with ${c.leadName}` : " · no lead yet"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {!c.leadUid && (
                      <button onClick={() => takeCase(c.id, profile)} className="btn-primary px-4 py-2 text-[14px]">
                        Step in
                      </button>
                    )}
                    <Link href={`/lead/case/${c.id}`} className="btn-quiet px-4 py-2 text-[14px]">
                      Open
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
