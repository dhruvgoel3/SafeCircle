"use client";

import Link from "next/link";
import { useState } from "react";
import { PenLine } from "lucide-react";
import { useStudentData } from "@/lib/student-context";
import { PageHead } from "@/components/DashShell";
import { Empty, Spinner } from "@/components/ui";
import CaseRow from "@/components/CaseRow";
import { cx } from "@/lib/helpers";

export default function MyCases() {
  const { cases, loading, inbox } = useStudentData();
  const [view, setView] = useState<"open" | "resolved">("open");
  const list = cases.filter((c) => (view === "open" ? c.status !== "resolved" : c.status === "resolved"));

  return (
    <div>
      <PageHead
        eyebrow="My cases"
        title="Everything you've shared"
        help="Each case has a plan, a live tracker of every task and a log of everyone who opened it."
        action={
          <Link href="/student/new" className="btn-primary">
            <PenLine className="h-4 w-4" aria-hidden /> Tell us something new
          </Link>
        }
      />
      <div className="mb-5 flex gap-2" role="tablist">
        {(["open", "resolved"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cx("rounded-xl border px-4 py-2 text-[14px] font-medium press", view === v ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink")}
          >
            {v === "open" ? "Open" : "Resolved"}{" "}
            <span className={view === v ? "text-lime" : "text-ink-faint"}>{cases.filter((c) => (v === "open" ? c.status !== "resolved" : c.status === "resolved")).length}</span>
          </button>
        ))}
      </div>
      {loading ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty
          title={view === "open" ? "No open cases" : "Nothing resolved yet"}
          body={view === "open" ? "When you're ready, tell your story. Nobody sees it until you confirm your plan." : "Resolved cases stay here, and you can still message the wellbeing lead."}
          action={
            view === "open" ? (
              <Link href="/student/new" className="btn-primary">
                Tell your story
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul key={view} className="stagger space-y-px bg-line">
          {list.map((c) => (
            <CaseRow key={c.id} c={c} unread={inbox.find((e) => e.caseId === c.id)?.unread ?? 0} />
          ))}
        </ul>
      )}
    </div>
  );
}
