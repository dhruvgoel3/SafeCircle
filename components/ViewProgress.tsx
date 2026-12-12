"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { circleById } from "@/lib/constants";
import type { CaseProgress } from "@/lib/data";
import { cx } from "@/lib/helpers";

const LABEL: Record<string, string> = { open: "New", in_progress: "In progress", blocked: "Waiting", done: "Done", cancelled: "Cancelled" };

export function progressOf(p?: CaseProgress) {
  const items = Object.values(p?.items ?? {}).filter((i) => i.status !== "cancelled");
  const done = items.filter((i) => i.status === "done").length;
  return { items, done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}

export function ProgressBar({ p }: { p?: CaseProgress }) {
  const { done, total, pct } = progressOf(p);
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 w-40 bg-white">
        <div className="h-2 bg-ink transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[12.5px] text-ink-soft">
        {done}/{total} tasks done
      </span>
    </div>
  );
}

/** Popup: how every department linked to this story is doing. No story, no names. */
export default function ViewProgress({ p, myDept }: { p?: CaseProgress; myDept?: string }) {
  const [open, setOpen] = useState(false);
  const { items } = progressOf(p);
  return (
    <>
      <button className="btn-quiet px-3 py-2 text-[13.5px]" onClick={() => setOpen(true)} disabled={!p}>
        View progress
      </button>
      {open && p && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={`Progress of story ${p.code}`} onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg bg-white p-6 animate-pop" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[13px] font-semibold text-ink-faint">Story {p.code}</p>
                <h2 className="text-[22px] font-light">Progress across departments</h2>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4">
              <ProgressBar p={p} />
            </div>
            <ul className="mt-5 divide-y divide-line">
              {items.map((i, k) => (
                <li key={k} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span>
                    <span className={cx("block text-[12.5px] font-semibold", i.dept === myDept ? "text-ink" : "text-ink-faint")}>
                      {circleById(i.dept)?.name}
                      {i.dept === myDept ? " (you)" : ""}
                    </span>
                    {i.title}
                  </span>
                  <span className={cx("chip shrink-0", i.status === "done" ? "bg-lime" : i.status === "blocked" ? "border border-dashed border-line-strong" : "border border-ink")}>{LABEL[i.status] ?? i.status}</span>
                </li>
              ))}
            </ul>
            {p.closed && <p className="mt-4 bg-lime p-3 text-[13.5px] font-semibold">All done. SafeCircle AI closed this story.</p>}
          </div>
        </div>
      )}
    </>
  );
}
