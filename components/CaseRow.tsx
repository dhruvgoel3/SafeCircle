"use client";

import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import { timeAgo } from "@/lib/helpers";
import type { CaseDoc } from "@/lib/types";

export default function CaseRow({ c, unread = 0 }: { c: CaseDoc; unread?: number }) {
  return (
    <li>
      <Link href={`/student/case/${c.id}`} className="group flex items-start gap-5 bg-paper p-6 transition-colors hover:bg-[#ededea]">
        <FolderOpen className="mt-1 h-5 w-5 shrink-0 text-ink-soft" aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold tracking-airy text-ink-faint">{c.code}</span>
            {c.status === "resolved" ? (
              <span className="chip bg-lime">Resolved</span>
            ) : c.leadName ? (
              <span className="chip bg-forest text-white">With {c.leadName}</span>
            ) : (
              <span className="chip border border-line-strong bg-white">{c.planStatus === "confirmed" ? "Teams working" : "Check your plan"}</span>
            )}
            {c.urgent && <span className="chip bg-alarm text-white">Urgent</span>}
            {unread > 0 && (
              <span className="chip animate-pop bg-ink text-white">
                {unread} new message{unread > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <p className="mt-2 text-[18px] font-light leading-snug">{c.title}</p>
          <p className="mt-1.5 text-[12.5px] text-ink-faint">Updated {timeAgo(c.updatedAt)}</p>
        </div>
        <ArrowRight className="mt-1 h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
      </Link>
    </li>
  );
}
