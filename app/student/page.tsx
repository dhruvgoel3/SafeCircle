"use client";

import Link from "next/link";
import { ArrowUpRight, Plus, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useMyCases } from "@/lib/data";
import { Badge, Spinner, TagChip } from "@/components/ui";
import Checkin from "@/components/Checkin";
import Resources from "@/components/Resources";
import CircleViz from "@/components/CircleViz";
import { timeAgo, toDate } from "@/lib/helpers";
import type { TagId } from "@/lib/constants";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function StudentHome() {
  const { profile, user } = useAuth();
  const { items, loading } = useMyCases(profile?.uid);
  const cases = [...items].sort((a, b) => (toDate(b.updatedAt)?.getTime() ?? 0) - (toDate(a.updatedAt)?.getTime() ?? 0));
  const tags = Array.from(new Set(cases.filter((c) => c.status !== "resolved").flatMap((c) => c.tags ?? []))) as TagId[];

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">{greeting()}, {profile?.alias}</p>
          <h1 className="mt-3 text-[42px] sm:text-[54px]">Your private space</h1>
          <p className="mt-3 max-w-[56ch] text-[16px] text-ink-soft">Everything you&rsquo;ve shared, and exactly where your help has reached.</p>
        </div>
        <Link href="/student/new" className="btn-primary px-6 py-3.5">
          <Plus className="h-4 w-4" aria-hidden /> {cases.length ? "Tell us something new" : "Tell your story"}
        </Link>
      </header>

      {user?.isAnonymous && (
        <div className="mt-8 flex flex-col gap-3 border-l-2 border-amber bg-amber-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[14.5px] text-ink">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden />
            You&rsquo;re anonymous on this device only. Add an email to keep access if you switch phones. Staff still won&rsquo;t see it.
          </p>
          <Link href="/student/account" className="btn-quiet shrink-0 py-2">
            Add an email
          </Link>
        </div>
      )}

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-10">
          <section aria-labelledby="cases-title">
            <h2 id="cases-title" className="text-[20px] font-medium">
              Your cases
            </h2>
            <div className="mt-4">
              {loading ? (
                <Spinner />
              ) : cases.length === 0 ? (
                <div className="grid items-center gap-6 bg-paper p-8 sm:grid-cols-[1fr_220px]">
                  <div>
                    <p className="text-[24px] font-light leading-snug">Nothing shared yet. Nobody sees anything until you choose your circle.</p>
                    <p className="mt-3 text-[14.5px] text-ink-soft">Write what&rsquo;s happening in your own words. It takes about three minutes, and you only ever do it once.</p>
                    <Link href="/student/new" className="btn-primary mt-6">
                      Tell your story
                    </Link>
                  </div>
                  <div className="hidden justify-center sm:flex">
                    <CircleViz consent={{ counselling: false, anti_ragging: false, attendance: false, academics: false, hostel: false }} size={210} />
                  </div>
                </div>
              ) : (
                <ul className="space-y-px bg-line">
                  {cases.map((c) => (
                    <li key={c.id}>
                      <Link href={`/student/case/${c.id}`} className="group flex items-start gap-5 bg-paper p-6 transition-colors hover:bg-[#ededea]">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13px] font-semibold tracking-airy text-ink-faint">{c.code}</span>
                            {c.status === "resolved" ? (
                              <Badge tone="good">Resolved</Badge>
                            ) : c.leadName ? (
                              <Badge tone="staff">With {c.leadName}</Badge>
                            ) : (
                              <Badge tone="neutral">Circle Lead within 24 h</Badge>
                            )}
                            {c.urgent && <Badge tone="urgent">Urgent</Badge>}
                          </div>
                          <p className="mt-2 text-[19px] font-light leading-snug">{c.title}</p>
                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            {c.tags?.map((t) => (
                              <TagChip key={t} id={t} active={false} />
                            ))}
                            <span className="ml-1 text-[12.5px] text-ink-faint">Updated {timeAgo(c.updatedAt)}</span>
                          </div>
                        </div>
                        <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <Resources tags={tags} limit={4} />
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          {profile && <Checkin uid={profile.uid} />}
          <div className="rounded-3xl bg-forest p-7 text-white">
            <p className="text-[18px] font-medium text-white">Need someone right now?</p>
            <p className="mt-2 text-[14px] text-white/70">These lines are free and open day and night.</p>
            <ul className="mt-5 space-y-3 text-[14.5px]">
              <li className="flex justify-between gap-3 border-t border-white/15 pt-3">
                <span className="text-white/80">Emergency</span>
                <a className="font-semibold text-lime" href="tel:112">
                  112
                </a>
              </li>
              <li className="flex justify-between gap-3 border-t border-white/15 pt-3">
                <span className="text-white/80">Tele-MANAS</span>
                <a className="font-semibold text-lime" href="tel:14416">
                  14416
                </a>
              </li>
              <li className="flex justify-between gap-3 border-t border-white/15 pt-3">
                <span className="text-white/80">Anti-ragging</span>
                <a className="font-semibold text-lime" href="tel:18001805522">
                  1800-180-5522
                </a>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
