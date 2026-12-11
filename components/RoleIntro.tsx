"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/lib/helpers";

/** "What you do here" strip at the top of each dashboard. Collapsible; remembers the choice. */
export default function RoleIntro({ id, role, title, steps }: { id: string; role: string; title: string; steps: string[] }) {
  const key = `intro-${id}`;
  const [open, setOpen] = useState(true);

  useEffect(() => {
    try {
      if (localStorage.getItem(key) === "closed") setOpen(false);
    } catch {}
  }, [key]);

  function toggle() {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(key, next ? "open" : "closed");
    } catch {}
  }

  return (
    <section className="mb-8 bg-paper">
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
        <span className="flex flex-wrap items-center gap-3">
          <span className="chip bg-lime text-ink">{role}</span>
          <span className="text-[15px] font-medium text-ink">{title}</span>
        </span>
        <ChevronDown className={cx("h-4 w-4 shrink-0 text-ink-soft transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ol className="grid gap-x-8 gap-y-3 border-t border-line px-5 pb-5 pt-4 text-[14px] text-ink sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink text-[12px] font-semibold">{i + 1}</span>
              <span className="text-ink-soft">{s}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
