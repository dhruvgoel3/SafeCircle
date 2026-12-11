"use client";

import { useState } from "react";
import { Check, Clock, Fingerprint, MessagesSquare, Sparkles, UserRound } from "lucide-react";
import Thread from "@/components/Thread";
import { ReplyBox } from "@/components/StudentTaskInbox";
import type { ActionDoc, CaseDoc } from "@/lib/types";
import { circleById } from "@/lib/constants";
import { cx, formatDate, toDate } from "@/lib/helpers";

const order: Record<string, number> = { open: 0, blocked: 1, done: 2, cancelled: 3, suggested: 4 };

export function taskState(a: ActionDoc) {
  if (a.status === "done") return { label: `Done${a.doneBy ? ` by ${a.doneBy}` : ""}`, tone: "done" as const };
  if (a.status === "cancelled") return { label: "Cancelled by the wellbeing lead", tone: "off" as const };
  if (a.status === "blocked" && a.blockedReason === "identity") return { label: "Waiting for you to share your roll number", tone: "you" as const };
  if (a.status === "blocked") return { label: `Starts after: ${a.waitingFor?.[0] ?? "another task"}`, tone: "wait" as const };
  if (a.waitingOnStudent) return { label: "They asked you something. Reply below", tone: "you" as const };
  if (a.acceptedAt) return { label: `${a.acceptedBy ?? "The team"} is on it, due ${a.reviewDate || "soon"}`, tone: "open" as const };
  return { label: `Sent, waiting to be picked up. Due ${a.reviewDate || "soon"}`, tone: "open" as const };
}

/** Delivery-style tracker: every task the AI created, what it's waiting on, and what's done. */
export default function Tracker({ c, actions }: { c: CaseDoc; actions: ActionDoc[] }) {
  const sorted = [...actions]
    .filter((a) => a.status !== "cancelled" && a.status !== "suggested")
    .sort((a, b) => order[a.status] - order[b.status] || (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0));

  const top = [
    { key: "rx", icon: Check, title: "Story received", detail: `Case ${c.code}`, when: c.createdAt, done: true },
    { key: "plan", icon: Sparkles, title: "Plan confirmed by you", detail: c.plan ? `${c.plan.departments.reduce((n, d) => n + d.tasks.length, 0)} tasks, sent in one go` : "Tasks sent", when: c.confirmedAt, done: true },
    ...(c.leadName ? [{ key: "lead", icon: UserRound, title: `${c.leadName} joined your case`, detail: "Wellbeing lead", when: c.firstContactAt, done: true }] : []),
  ];

  return (
    <div>
      <ol className="space-y-4">
        {top.map((s) => (
          <li key={s.key} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-lime" aria-hidden>
              <s.icon className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold">{s.title}</p>
              <p className="text-[13px] text-ink-faint">
                {s.detail}
                {s.when ? `, ${formatDate(s.when, true)}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <ul className="stagger mt-6 space-y-px bg-line">
        {sorted.map((a) => (
          <TaskItem key={a.id} a={a} c={c} st={taskState(a)} />
        ))}
      </ul>
      {c.status === "resolved" && <p className="mt-5 text-[14px] font-semibold">Case resolved. You can still write to us any time.</p>}
    </div>
  );
}

function TaskItem({ a, c, st }: { a: ActionDoc; c: CaseDoc; st: ReturnType<typeof taskState> }) {
  const [open, setOpen] = useState(false);
  return (
            <li className={cx("p-4", st.tone === "done" ? "bg-white" : "bg-paper")}>
              <div className="flex items-start gap-3">
                <span
                  className={cx(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                    st.tone === "done" ? "border-ink bg-lime" : st.tone === "open" ? "border-ink bg-white" : "border-dashed border-line-strong bg-white"
                  )}
                  aria-hidden
                >
                  {st.tone === "done" ? (
                    <Check className="h-3 w-3" strokeWidth={3} />
                  ) : st.tone === "open" ? (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-ink" />
                  ) : st.tone === "you" ? (
                    <Fingerprint className="h-3 w-3 text-ink-soft" />
                  ) : (
                    <Clock className="h-3 w-3 text-ink-soft" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold tracking-airy text-ink-faint">{circleById(a.department)?.name}</p>
                  <p className={cx("text-[14.5px] font-semibold", st.tone === "done" && "text-ink-soft")}>{a.title}</p>
                  <p className={cx("mt-0.5 text-[13px]", st.tone === "you" ? "font-semibold text-ink" : "text-ink-faint")}>
                    {st.label}
                    {st.tone === "done" && a.doneAt ? `, ${formatDate(a.doneAt, true)}` : ""}
                  </p>
                  {a.status === "done" && a.outcome && <p className="mt-2 border-l-2 border-lime pl-3 text-[13.5px] text-ink">{a.outcome}</p>}
                  {a.status !== "done" && a.lastUpdate && !open && <p className="mt-1.5 text-[13px] text-ink-soft">&ldquo;{a.lastUpdate}&rdquo;</p>}
                  {(a.acceptedAt || a.lastUpdate) && (
                    <button onClick={() => setOpen((x) => !x)} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold underline-offset-4 hover:underline">
                      <MessagesSquare className="h-3.5 w-3.5" aria-hidden /> {open ? "Hide conversation" : "Conversation with this team"}
                    </button>
                  )}
                  {open && (
                    <>
                      <Thread actionId={a.id} viewer="student" />
                      {a.status !== "done" && <ReplyBox a={a} alias={c.alias} compact />}
                    </>
                  )}
                </div>
              </div>
            </li>
  );
}
