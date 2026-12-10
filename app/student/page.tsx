"use client";

import Link from "next/link";
import { ChevronRight, Plus, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useMyCases } from "@/lib/data";
import { Badge, Empty, Spinner, TagChip } from "@/components/ui";
import RoleIntro from "@/components/RoleIntro";
import { timeAgo, toDate } from "@/lib/helpers";

export default function StudentHome() {
  const { profile, user } = useAuth();
  const { items, loading } = useMyCases(profile?.uid);
  const cases = [...items].sort((a, b) => (toDate(b.updatedAt)?.getTime() ?? 0) - (toDate(a.updatedAt)?.getTime() ?? 0));

  return (
    <div>
      <RoleIntro
        id="student"
        role="Student"
        title="Your private space. Staff only know you by your alias."
        steps={[
          "Tell your story once and choose who's in your circle.",
          "Your Circle Lead picks it up and messages you here.",
          "Share your identity only when you're ready, and watch every task get done.",
        ]}
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold">Your cases</h1>
          <p className="mt-1 text-ink-soft">Everything you&rsquo;ve shared, and where your help has reached.</p>
        </div>
        {cases.length > 0 && (
          <Link href="/student/new" className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Tell us something new
          </Link>
        )}
      </div>

      {user?.isAnonymous && (
        <div className="mt-6 flex flex-col gap-3 rounded-lg border border-amber/25 bg-amber-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-[14px] text-ink">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden />
            You&rsquo;re anonymous on this device only. Add an email to keep access if you clear your browser or switch phones. Staff still won&rsquo;t see it.
          </p>
          <Link href="/student/account" className="btn-quiet shrink-0 py-2">
            Add an email
          </Link>
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <Spinner />
        ) : cases.length === 0 ? (
          <Empty
            title="Nothing shared yet"
            body="When you're ready, write what's happening in your own words. Nobody sees it until you choose your circle."
            action={
              <Link href="/student/new" className="btn-primary px-6 py-3">
                Tell your story
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {cases.map((c) => (
              <li key={c.id}>
                <Link href={`/student/case/${c.id}`} className="panel group flex items-center gap-4 p-5 transition-colors hover:border-line-strong">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-semibold text-ink-faint">{c.code}</span>
                      {c.status === "resolved" ? <Badge tone="good">Resolved</Badge> : c.leadName ? <Badge tone="staff">With {c.leadName}</Badge> : <Badge tone="neutral">Waiting for a Circle Lead</Badge>}
                      {c.urgent && <Badge tone="urgent">Urgent</Badge>}
                    </div>
                    <p className="mt-1.5 truncate text-[16px] font-semibold">{c.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {c.tags?.map((t) => (
                        <TagChip key={t} id={t} />
                      ))}
                      <span className="ml-1 text-[12.5px] text-ink-faint">Updated {timeAgo(c.updatedAt)}</span>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-ink-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
