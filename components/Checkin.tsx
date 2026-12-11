"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { MOODS } from "@/lib/constants";
import { saveCheckin, todayKey, useCheckins } from "@/lib/data";
import { cx, formatDate } from "@/lib/helpers";
import type { CheckinDoc } from "@/lib/types";

/** One tap a day. The trend is shared with the student's Circle Lead only. */
export default function Checkin({ uid }: { uid: string }) {
  const { items } = useCheckins(uid);
  const today = items.find((c) => c.id === todayKey());
  const [busy, setBusy] = useState<number | null>(null);

  async function pick(v: number) {
    setBusy(v);
    try {
      await saveCheckin(uid, v);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="panel p-6 sm:p-7" aria-labelledby="checkin-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="checkin-title" className="text-[20px] font-medium">
            How are you feeling today?
          </h2>
          <p className="mt-1 text-[14px] text-ink-soft">One tap. Only your Circle Lead sees the trend, never departments.</p>
        </div>
        {today && (
          <span className="chip bg-lime text-ink">
            <Check className="h-3 w-3" aria-hidden /> Checked in today
          </span>
        )}
      </div>
      <div className="mt-5 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Mood today">
        {MOODS.map((m) => {
          const active = today?.mood === m.value;
          return (
            <button
              key={m.value}
              role="radio"
              aria-checked={active}
              disabled={busy !== null}
              onClick={() => pick(m.value)}
              className={cx(
                "flex flex-col items-center gap-2 rounded-xl border px-1 py-3.5 text-[13px] font-medium transition-colors",
                active ? "border-ink bg-ink text-white" : "border-line-strong bg-white hover:border-ink"
              )}
            >
              <MoodDot value={m.value} active={active} />
              {m.label}
            </button>
          );
        })}
      </div>
      {items.length > 1 && <MoodTrend items={items} />}
    </section>
  );
}

function MoodDot({ value, active }: { value: number; active: boolean }) {
  // Five fill levels instead of emoji: calm and readable.
  return (
    <span className="flex h-6 items-end gap-[3px]" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cx("w-[4px] rounded-full", i <= value ? (active ? "bg-lime" : "bg-ink") : active ? "bg-white/25" : "bg-ink/15")} style={{ height: 6 + i * 3.5 }} />
      ))}
    </span>
  );
}

export function MoodTrend({ items, compact = false }: { items: CheckinDoc[]; compact?: boolean }) {
  const last = [...items].sort((a, b) => a.id.localeCompare(b.id)).slice(-7);
  return (
    <div className={compact ? "" : "mt-6 border-t border-line pt-5"}>
      {!compact && <p className="text-[13px] font-semibold tracking-airy text-ink-soft">Your last {last.length} days</p>}
      <div className="mt-3 flex items-end gap-2" role="img" aria-label={`Mood over the last ${last.length} days: ${last.map((c) => MOODS[c.mood - 1].label).join(", ")}`}>
        {last.map((c) => (
          <div key={c.id} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex h-16 w-full items-end bg-white">
              <div className={cx("w-full", c.mood <= 2 ? "bg-ink" : "bg-lime")} style={{ height: `${c.mood * 20}%` }} />
            </div>
            <span className="text-[11px] text-ink-faint">{formatDate(c.at).split(" ")[0]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
