"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { postCommunity, useCommunity } from "@/lib/data";
import { circleById } from "@/lib/constants";
import { PageHead } from "@/components/DashShell";
import { cx, formatDate } from "@/lib/helpers";

/** One group chat for every department. No student names or stories here. */
export default function Community() {
  const { profile } = useAuth();
  const { items } = useCommunity();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [items.length]);
  const dept = profile?.department ?? "lead";
  return (
    <div>
      <PageHead eyebrow="Communities" title="All departments" help="Every message here goes to all departments. Refer to stories by their ID only, never by student name." />
      <div className="flex h-[560px] flex-col bg-paper">
        <div className="flex-1 space-y-2 overflow-y-auto p-5">
          {items.length === 0 && <p className="text-center text-[14px] text-ink-faint">Say hello to the other departments.</p>}
          {items.map((m) => {
            const me = m.dept === dept && m.name === profile?.name;
            return (
              <div key={m.id} className={cx("max-w-[75%] px-4 py-2.5", me ? "ml-auto bg-ink text-white" : "bg-white")}>
                <p className={cx("text-[12px] font-semibold", me ? "text-lime" : "text-forest-grove")}>
                  {m.name} · {circleById(m.dept)?.short ?? "Wellbeing lead"}
                </p>
                <p className="text-[14.5px]">{m.text}</p>
                <p className={cx("mt-0.5 text-right text-[11px]", me ? "text-white/60" : "text-ink-faint")}>{formatDate(m.at, true)}</p>
              </div>
            );
          })}
          <div ref={end} />
        </div>
        <form
          className="flex gap-2 border-t border-line bg-white p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim() || !profile) return;
            await postCommunity(dept, profile.name ?? "Staff", text.trim());
            setText("");
          }}
        >
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message all departments…" aria-label="Message" />
          <button className="btn-primary shrink-0">Send</button>
        </form>
      </div>
    </div>
  );
}
