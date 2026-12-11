"use client";

import { useId, useState } from "react";
import { ChevronDown, Clock } from "lucide-react";
import { RESOURCES, TagId } from "@/lib/constants";
import { cx } from "@/lib/helpers";

/** "While you wait": short, practical help matched to what the student wrote about. */
export default function Resources({ tags, limit = 3, title = "While you wait" }: { tags?: TagId[]; limit?: number; title?: string }) {
  const matched = tags?.length ? RESOURCES.filter((r) => r.for.some((t) => tags.includes(t))) : RESOURCES;
  const list = (matched.length ? matched : RESOURCES).slice(0, limit);
  const [open, setOpen] = useState<string | null>(null);
  const hid = useId();

  return (
    <section aria-labelledby={hid}>
      <h2 id={hid} className="text-[20px] font-medium">
        {title}
      </h2>
      <p className="mt-1 text-[14px] text-ink-soft">Small things that help today, picked for what you&rsquo;re dealing with.</p>
      <ul className="stagger mt-4 divide-y divide-line border-y border-line">
        {list.map((r) => {
          const isOpen = open === r.id;
          return (
            <li key={r.id}>
              <button onClick={() => setOpen(isOpen ? null : r.id)} aria-expanded={isOpen} className="group flex w-full items-center justify-between gap-4 py-4 text-left">
                <span>
                  <span className="block text-[15px] font-semibold transition-colors group-hover:underline group-hover:underline-offset-4">{r.title}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-ink-faint">
                    <Clock className="h-3.5 w-3.5" aria-hidden /> {r.minutes} min
                  </span>
                </span>
                <ChevronDown className={cx("h-4 w-4 shrink-0 transition-transform", isOpen && "rotate-180")} aria-hidden />
              </button>
              {isOpen && (
                <ol className="stagger mb-5 ml-1 space-y-2.5">
                  {r.steps.map((s, i) => (
                    <li key={s} className="flex gap-3 text-[14.5px] leading-relaxed">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime text-[12px] font-semibold">{i + 1}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
