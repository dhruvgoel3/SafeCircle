"use client";

import { Check } from "lucide-react";
import type { ActionDoc, CaseDoc } from "@/lib/types";
import { circleById } from "@/lib/constants";
import { cx, formatDate, toDate } from "@/lib/helpers";

interface Step {
  key: string;
  title: string;
  detail: string;
  done: boolean;
  when?: any;
}

/** A delivery-style tracker: the student always knows where their help is. */
export default function Tracker({ c, actions }: { c: CaseDoc; actions: ActionDoc[] }) {
  const sorted = [...actions].sort((a, b) => (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0));
  const steps: Step[] = [
    { key: "received", title: "Case received", detail: `Your code is ${c.code}. Only you and your Circle Lead can open it.`, done: true, when: c.createdAt },
    {
      key: "lead",
      title: c.leadName ? `${c.leadName} is your Circle Lead` : "Circle Lead being assigned",
      detail: c.leadName ? "One person now coordinates everything for you." : "Usually within 24 hours. Urgent cases go first.",
      done: !!c.leadName,
    },
    ...sorted.map((a) => ({
      key: a.id,
      title: `${circleById(a.department)?.name}: ${a.title}`,
      detail: a.status === "done" ? `Done${a.doneBy ? ` by ${a.doneBy}` : ""}` : `In progress · review by ${a.reviewDate || "soon"}`,
      done: a.status === "done",
      when: a.status === "done" ? a.doneAt : a.createdAt,
    })),
  ];
  if (c.status === "resolved") steps.push({ key: "resolved", title: "Case resolved", detail: "You can still message your Circle Lead any time.", done: true });

  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={s.key} className="relative flex gap-3 pb-5 last:pb-0">
            {!last && <span className={cx("absolute left-[11px] top-6 h-[calc(100%-18px)] w-px", s.done ? "bg-haven" : "bg-line-strong")} aria-hidden />}
            <span
              className={cx(
                "relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                s.done ? "border-haven bg-haven text-white" : "border-line-strong bg-paper"
              )}
              aria-hidden
            >
              {s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-ink-faint" />}
            </span>
            <div className="min-w-0">
              <p className={cx("text-[14px] font-semibold", s.done ? "text-ink" : "text-ink-soft")}>
                {s.title}
                <span className="sr-only">{s.done ? " (done)" : " (pending)"}</span>
              </p>
              <p className="text-[13px] text-ink-faint">
                {s.detail}
                {s.when ? ` · ${formatDate(s.when, true)}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
