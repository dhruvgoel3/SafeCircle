"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAllActions, useAllCases } from "@/lib/data";
import { Badge, Empty, Spinner, Stat, TagChip } from "@/components/ui";
import RoleIntro from "@/components/RoleIntro";
import { cx, needsAttention, timeAgo, toDate } from "@/lib/helpers";
import { CIRCLE, TAGS, TagId } from "@/lib/constants";
import type { CaseDoc } from "@/lib/types";

type Filter = "open" | "mine" | "unassigned" | "attention" | "urgent" | "resolved";

function hours(ms: number) {
  const h = ms / 3600e3;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h.toFixed(1)} h`;
}

export default function LeadHome() {
  const { profile } = useAuth();
  const { items, loading, error } = useAllCases(!!profile);
  const { items: actions } = useAllActions(!!profile);
  const [filter, setFilter] = useState<Filter>("open");
  const [q, setQ] = useState("");

  const open = items.filter((c) => c.status !== "resolved");
  const counts = {
    open: open.length,
    mine: open.filter((c) => c.leadUid === profile?.uid).length,
    unassigned: open.filter((c) => !c.leadUid).length,
    attention: open.filter(needsAttention).length,
    urgent: open.filter((c) => c.urgent).length,
    resolved: items.length - open.length,
  };

  // Insights
  const firstContacts = items
    .map((c) => {
      const a = toDate(c.createdAt)?.getTime();
      const b = toDate(c.firstContactAt)?.getTime();
      return a && b && b >= a ? b - a : null;
    })
    .filter((x): x is number => x !== null);
  const avgFirst = firstContacts.length ? firstContacts.reduce((s, x) => s + x, 0) / firstContacts.length : null;
  const tagCounts = (Object.keys(TAGS) as TagId[])
    .map((t) => ({ t, n: open.filter((c) => c.tags?.includes(t)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxTag = Math.max(1, ...tagCounts.map((x) => x.n));
  const openActions = actions.filter((a) => a.status === "open");
  const deptLoad = CIRCLE.map((m) => ({ m, open: openActions.filter((a) => a.department === m.id).length, done: actions.filter((a) => a.department === m.id && a.status === "done").length }));

  const list = useMemo(() => {
    let l: CaseDoc[];
    switch (filter) {
      case "mine":
        l = open.filter((c) => c.leadUid === profile?.uid);
        break;
      case "unassigned":
        l = open.filter((c) => !c.leadUid);
        break;
      case "attention":
        l = open.filter(needsAttention);
        break;
      case "urgent":
        l = open.filter((c) => c.urgent);
        break;
      case "resolved":
        l = items.filter((c) => c.status === "resolved");
        break;
      default:
        l = open;
    }
    const s = q.trim().toLowerCase();
    if (s) l = l.filter((c) => [c.code, c.alias, c.identity?.name, c.identity?.roll, c.title].some((v) => v?.toLowerCase().includes(s)));
    return [...l].sort(
      (a, b) =>
        Number(b.urgent) - Number(a.urgent) ||
        Number(!b.leadUid) - Number(!a.leadUid) ||
        Number(needsAttention(b)) - Number(needsAttention(a)) ||
        (toDate(b.updatedAt)?.getTime() ?? 0) - (toDate(a.updatedAt)?.getTime() ?? 0)
    );
  }, [items, filter, q, profile?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "open", label: "All open" },
    { id: "mine", label: "My cases" },
    { id: "unassigned", label: "Unassigned" },
    { id: "attention", label: "Untouched 48h+" },
    { id: "urgent", label: "Urgent" },
    { id: "resolved", label: "Resolved" },
  ];

  return (
    <div className="mx-auto max-w-page">
      <RoleIntro
        id="lead"
        role="Circle Lead"
        title="You own cases end to end and coordinate every department."
        steps={[
          "Open a case. Urgent, unassigned and untouched ones are always on top. Press Take this case.",
          "Talk with the student. They see your name; you see their alias until they choose to reveal.",
          "Send action cards to teams inside the student's circle. Resolve the case when every task is done.",
        ]}
      />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Good to see you, {profile?.name?.replace(/^(Ms|Mr|Mrs|Dr|Prof)\.?\s+/, "").split(" ")[0]}</p>
          <h1 className="mt-2 text-[44px] sm:text-[52px]">Cases</h1>
        </div>
        <p className="max-w-[44ch] text-[14.5px] text-ink-soft">Students who reached out. Urgent and unassigned cases rise to the top, so nobody waits in silence.</p>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        <Stat label="Open cases" value={counts.open} note={`${counts.resolved} resolved`} />
        <Stat label="Waiting for a lead" value={counts.unassigned} note="Promise: within 24 hours" />
        <Stat label="Average first contact" value={avgFirst ? hours(avgFirst) : "–"} note="From story sent to first reply" />
        <Stat label="Urgent" value={counts.urgent} tone={counts.urgent ? "alarm" : undefined} note={`${counts.attention} untouched for 48 h+`} />
      </dl>

      <div className="mt-px grid gap-px bg-line lg:grid-cols-2">
        <section className="bg-paper p-6" aria-labelledby="facing">
          <h2 id="facing" className="text-[16px] font-semibold">
            What students are facing
          </h2>
          <p className="text-[13px] text-ink-faint">Open cases by topic</p>
          <ul className="mt-4 space-y-2.5">
            {tagCounts.length === 0 && <li className="text-[13.5px] text-ink-faint">No open cases.</li>}
            {tagCounts.map(({ t, n }) => (
              <li key={t} className="grid grid-cols-[100px_1fr_28px] items-center gap-3 text-[13.5px]">
                <span>{TAGS[t].label}</span>
                <span className="h-3 bg-white">
                  <span className="block h-3 bg-ink" style={{ width: `${(n / maxTag) * 100}%` }} />
                </span>
                <span className="text-right font-semibold">{n}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="bg-paper p-6" aria-labelledby="load">
          <h2 id="load" className="text-[16px] font-semibold">
            Departments
          </h2>
          <p className="text-[13px] text-ink-faint">Open and completed action cards</p>
          <ul className="mt-4 divide-y divide-line">
            {deptLoad.map(({ m, open, done }) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-[13.5px]">
                <span>{m.name}</span>
                <span className="flex items-center gap-3">
                  <span className={cx("chip", open ? "bg-lime text-ink" : "border border-line-strong text-ink-faint")}>{open} open</span>
                  <span className="w-16 text-right text-ink-faint">{done} done</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter cases">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cx(
                "rounded-xl border px-3.5 py-2 text-[13.5px] font-medium tracking-airy",
                filter === f.id ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink-soft hover:border-ink hover:text-ink"
              )}
            >
              {f.label} <span className={filter === f.id ? "text-lime" : "text-ink-faint"}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <label className="relative block lg:w-80">
          <span className="sr-only">Search cases</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input className="field pl-10" placeholder="Search code, name or roll no." value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="mt-5">
        {loading ? (
          <Spinner />
        ) : error ? (
          <p className="text-alarm">{error}</p>
        ) : list.length === 0 ? (
          <Empty title="Nothing here" body="No cases match this view right now." />
        ) : (
          <div className="border-t border-ink">
            <div className="hidden grid-cols-[1.5fr_1.2fr_1fr_0.8fr_24px] gap-4 border-b border-line px-4 py-3 text-[12.5px] font-semibold tracking-airy text-ink-faint md:grid">
              <span>Student</span>
              <span>What it involves</span>
              <span>Circle Lead</span>
              <span>Last activity</span>
              <span />
            </div>
            <ul className="divide-y divide-line border-b border-line">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/lead/case/${c.id}`}
                    className="group grid gap-2 px-4 py-5 hover:bg-paper md:grid-cols-[1.5fr_1.2fr_1fr_0.8fr_24px] md:items-center md:gap-4"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[16px] font-semibold">{c.revealed && c.identity ? c.identity.name : c.alias}</span>
                        {c.urgent && <Badge tone="urgent">Urgent</Badge>}
                        {!c.leadUid && <Badge tone="good">New</Badge>}
                        {needsAttention(c) && <Badge tone="attention">48h+</Badge>}
                      </span>
                      <span className="mt-1 block truncate text-[13.5px] text-ink-soft">{c.title}</span>
                      <span className="mt-0.5 block text-[12.5px] text-ink-faint">
                        {c.code}, {c.revealed ? `Roll ${c.identity?.roll}` : "identity sealed"}
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-1">
                      {c.tags?.map((t) => (
                        <TagChip key={t} id={t} active={false} />
                      ))}
                    </span>
                    <span className="text-[14px]">{c.leadName ?? <span className="text-ink-faint">Unassigned</span>}</span>
                    <span className="text-[13.5px] text-ink-soft">{timeAgo(c.updatedAt)}</span>
                    <ArrowUpRight className="hidden h-4 w-4 text-ink-faint group-hover:text-ink md:block" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
