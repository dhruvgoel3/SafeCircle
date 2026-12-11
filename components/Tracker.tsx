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

/** Delivery-style tracker: the student always knows where their help has reached. */
export default function Tracker({ c, actions }: { c: CaseDoc; actions: ActionDoc[] }) {
  const sorted = [...actions].sort((a, b) => (toDate(a.createdAt)?.getTime() ?? 0) - (toDate(b.createdAt)?.getTime() ?? 0));
  const steps: Step[] = [
    { key: "received", title: "Case received", detail: `Code ${c.code}. Only you and your Circle Lead can open it.`, done: true, when: c.createdAt },
    {
      key: "lead",
      title: c.leadName ? `${c.leadName} is your Circle Lead` : "A Circle Lead is being assigned",
      detail: c.leadName ? "One person now coordinates everything for you." : "Within 24 hours. Urgent cases go first.",
      done: !!c.leadName,
      when: c.firstContactAt,
    },
    ...sorted.map((a) => ({
      key: a.id,
      title: `${circleById(a.department)?.name}: ${a.title}`,
      detail: a.status === "done" ? `Done${a.doneBy ? ` by ${a.doneBy}` : ""}` : `In progress, review by ${a.reviewDate || "soon"}`,
      done: a.status === "done",
      when: a.status === "done" ? a.doneAt : a.createdAt,
    })),
  ];
  if (c.status === "resolved") steps.push({ key: "resolved", title: "Case resolved", detail: "You can still message your Circle Lead any time.", done: true });

  return (
    <ol className="stagger relative">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span className={cx("absolute left-[13px] top-7 h-[calc(100%-20px)] w-px", s.done ? "bg-ink" : "bg-line-strong")} aria-hidden />}
            <span
              className={cx(
                "relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                s.done ? "border-ink bg-lime text-ink" : "border-line-strong bg-white"
              )}
              aria-hidden
            >
              {s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-ink-faint" />}
            </span>
            <div className="min-w-0">
              <p className={cx("text-[14.5px] font-semibold", s.done ? "text-ink" : "text-ink-soft")}>
                {s.title}
                <span className="sr-only">{s.done ? " (done)" : " (pending)"}</span>
              </p>
              <p className="mt-0.5 text-[13px] text-ink-faint">
                {s.detail}
                {s.when ? `, ${formatDate(s.when, true)}` : ""}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
