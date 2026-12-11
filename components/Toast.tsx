"use client";

import Link from "next/link";
import { X } from "lucide-react";

export interface ToastItem {
  id: string;
  title: string;
  body: string;
  href?: string;
  cta?: string;
}

/** Live alerts that slide in at the top right and close themselves. */
export default function Toasts({ items, onClose }: { items: ToastItem[]; onClose: (id: string) => void }) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="pointer-events-auto animate-slide-in border border-ink bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-lime animate-pulse-ring" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold">{t.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[13.5px] text-ink-soft">{t.body}</p>
              {t.href && (
                <Link href={t.href} onClick={() => onClose(t.id)} className="btn-primary mt-3 px-3.5 py-1.5 text-[13px]">
                  {t.cta ?? "Open"}
                </Link>
              )}
            </div>
            <button onClick={() => onClose(t.id)} className="rounded-full p-1 text-ink-faint hover:bg-paper hover:text-ink" aria-label="Dismiss">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
