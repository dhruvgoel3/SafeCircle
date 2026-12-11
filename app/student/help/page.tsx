"use client";

import { Phone } from "lucide-react";
import { useStudentData } from "@/lib/student-context";
import { PageHead } from "@/components/DashShell";
import Resources from "@/components/Resources";
import { HELPLINES, TagId } from "@/lib/constants";

export default function Help() {
  const { cases } = useStudentData();
  const tags = Array.from(new Set(cases.filter((c) => c.status !== "resolved").flatMap((c) => c.tags ?? []))) as TagId[];
  return (
    <div>
      <PageHead eyebrow="Help and self-care" title="Something useful for today" help="Short, practical steps, picked for what you're dealing with. Your Circle Lead is still working on the rest." />
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-12 animate-rise">
          {tags.length > 0 && <Resources tags={tags} limit={4} title="Picked for you" />}
          <Resources limit={20} title="All guides" />
        </div>
        <aside className="rounded-3xl bg-forest p-7 text-white animate-rise lg:sticky lg:top-12">
          <p className="text-[20px] font-medium text-white">Talk to someone now</p>
          <p className="mt-2 text-[14px] text-white/70">If you&rsquo;re in danger or can&rsquo;t wait, these are free and open day and night.</p>
          <ul className="mt-6 space-y-3">
            {HELPLINES.map((h) => (
              <li key={h.number}>
                <a href={`tel:${h.number.replace(/-/g, "")}`} className="lift flex items-center gap-3 rounded-xl bg-forest-grove px-4 py-3.5">
                  <Phone className="h-4 w-4 text-lime" aria-hidden />
                  <span>
                    <span className="block text-[17px] font-semibold text-lime">{h.number}</span>
                    <span className="block text-[12.5px] text-white/75">
                      {h.name}, {h.note.toLowerCase()}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
