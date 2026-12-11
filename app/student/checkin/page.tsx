"use client";

import { useAuth } from "@/lib/auth";
import { useCheckins } from "@/lib/data";
import { PageHead } from "@/components/DashShell";
import Checkin from "@/components/Checkin";
import { MOODS } from "@/lib/constants";
import { formatDate } from "@/lib/helpers";

export default function CheckinPage() {
  const { profile } = useAuth();
  const { items } = useCheckins(profile?.uid);
  const avg = items.length ? items.slice(0, 7).reduce((s, c) => s + c.mood, 0) / Math.min(7, items.length) : null;

  return (
    <div>
      <PageHead
        eyebrow="Daily check-in"
        title="How are you, really?"
        help="One tap a day. If your week dips, the wellbeing lead can notice and reach out before things get worse. Departments never see this."
      />
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="animate-rise">{profile && <Checkin uid={profile.uid} />}</div>
        <aside className="space-y-px bg-line animate-rise [animation-delay:120ms]">
          <div className="bg-paper p-6">
            <p className="text-[13px] font-semibold tracking-airy text-ink-soft">Your week on average</p>
            <p className="mt-2 text-[34px] font-light">{avg ? MOODS[Math.round(avg) - 1].label : "–"}</p>
          </div>
          <div className="bg-paper p-6">
            <p className="text-[13px] font-semibold tracking-airy text-ink-soft">History</p>
            <ul className="mt-3 divide-y divide-line text-[14px]">
              {items.length === 0 && <li className="py-2 text-ink-faint">No check-ins yet.</li>}
              {items.slice(0, 10).map((c) => (
                <li key={c.id} className="flex justify-between py-2">
                  <span className="text-ink-soft">{formatDate(c.at)}</span>
                  <span className="font-semibold">{MOODS[c.mood - 1].label}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
