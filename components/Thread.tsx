"use client";

import { HelpCircle } from "lucide-react";
import { useThread } from "@/lib/data";
import { cx, formatDate } from "@/lib/helpers";

const WHO = { dept: "Department", student: "Student", lead: "Wellbeing lead" } as const;

/** The conversation on one task: updates and questions from the department, replies from the student. */
export default function Thread({ actionId, viewer }: { actionId: string; viewer: "dept" | "student" | "lead" }) {
  const { items, loading } = useThread(actionId);
  if (loading) return <p className="mt-3 text-[13px] text-ink-faint">Loading…</p>;
  if (!items.length) return <p className="mt-3 text-[13px] text-ink-faint">No updates yet.</p>;
  return (
    <ul className="mt-3 space-y-2">
      {items.map((t) => {
        const mine = t.from === viewer;
        const name = t.from === "student" && viewer !== "student" ? "The student" : t.name;
        return (
          <li key={t.id} className={cx("max-w-[85%] px-4 py-3 text-[14px]", mine ? "ml-auto bg-ink text-white" : t.kind === "question" ? "border border-ink bg-white" : "bg-white")}>
            <p className={cx("flex items-center gap-1.5 text-[12px] font-semibold", mine ? "text-white/70" : "text-ink-faint")}>
              {t.kind === "question" && <HelpCircle className="h-3.5 w-3.5" aria-hidden />}
              {name} · {WHO[t.from]}
              {t.kind === "question" ? " asked" : t.kind === "answer" ? " replied" : ""} · {formatDate(t.at, true)}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{t.text}</p>
          </li>
        );
      })}
    </ul>
  );
}
