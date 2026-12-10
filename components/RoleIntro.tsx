"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/lib/helpers";

/**
 * A short "what you do here" strip at the top of each dashboard, so anyone (a judge, a new
 * staff member) understands the screen in five seconds. Collapsible; remembers the choice.
 */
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
    <section className="mb-6 rounded-lg border border-slateblue/20 bg-slateblue-soft/60">
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span className="flex flex-wrap items-center gap-2">
          <span className="chip bg-slateblue text-white">{role}</span>
          <span className="text-[14.5px] font-semibold text-ink">{title}</span>
        </span>
        <ChevronDown className={cx("h-4 w-4 shrink-0 text-ink-soft transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ol className="grid gap-x-6 gap-y-2 px-4 pb-4 text-[13.5px] text-ink sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s} className="flex gap-2">
              <span className="font-display font-semibold text-slateblue">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
