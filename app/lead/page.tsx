"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAllCases } from "@/lib/data";
import { Badge, Empty, Spinner, TagChip } from "@/components/ui";
import RoleIntro from "@/components/RoleIntro";
import { cx, needsAttention, timeAgo } from "@/lib/helpers";
import type { CaseDoc } from "@/lib/types";

type Filter = "open" | "mine" | "unassigned" | "attention" | "urgent" | "resolved";

export default function LeadHome() {
  const { profile } = useAuth();
  const { items, loading, error } = useAllCases(!!profile);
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
    // urgent first, then needs-attention, then most recent
    return [...l].sort((a, b) => Number(b.urgent) - Number(a.urgent) || Number(needsAttention(b)) - Number(needsAttention(a)));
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
    <div className="mx-auto max-w-6xl">
      <RoleIntro
        id="lead"
        role="Circle Lead"
        title="You own cases end to end and coordinate every department."
        steps={[
          "Open a case (urgent and 48h-untouched ones are on top) and press Take this case.",
          "Talk with the student in Conversation. They only see your name; you see their alias until they reveal.",
          "Send action cards to the teams in the student's circle, then resolve the case when all are done.",
        ]}
      />
      <h1 className="text-[30px] font-semibold">Cases</h1>
      <p className="mt-1 text-ink-soft">Students who reached out. Urgent and untouched cases rise to the top.</p>

      <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-paper sm:grid-cols-4">
        <Stat label="Open cases" value={counts.open} />
        <Stat label="Waiting for a lead" value={counts.unassigned} tone={counts.unassigned ? "ink" : undefined} />
        <Stat label="Untouched for 48 h" value={counts.attention} tone={counts.attention ? "amber" : undefined} />
        <Stat label="Urgent" value={counts.urgent} tone={counts.urgent ? "alarm" : undefined} />
      </dl>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter cases">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cx(
                "rounded-full border px-3 py-1.5 text-[13px] font-semibold",
                filter === f.id ? "border-ink bg-ink text-white" : "border-line-strong bg-paper text-ink-soft hover:text-ink"
              )}
            >
              {f.label} <span className={filter === f.id ? "text-white/60" : "text-ink-faint"}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Search cases</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input className="field pl-9" placeholder="Search code, name or roll no." value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="mt-4">
        {loading ? (
          <Spinner />
        ) : error ? (
          <p className="text-alarm">{error}</p>
        ) : list.length === 0 ? (
          <Empty title="Nothing here" body="No cases match this view right now." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-line bg-paper">
            <div className="hidden grid-cols-[1.4fr_1.2fr_1fr_0.8fr_24px] gap-4 border-b border-line bg-mist/60 px-5 py-2.5 text-[12.5px] font-semibold text-ink-faint md:grid">
              <span>Student</span>
              <span>What it involves</span>
              <span>Circle Lead</span>
              <span>Last activity</span>
              <span />
            </div>
            <ul className="divide-y divide-line">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/lead/case/${c.id}`}
                    className="grid gap-2 px-5 py-4 hover:bg-haven-wash/60 md:grid-cols-[1.4fr_1.2fr_1fr_0.8fr_24px] md:items-center md:gap-4"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{c.revealed && c.identity ? c.identity.name : c.alias}</span>
                        {c.urgent && <Badge tone="urgent">Urgent</Badge>}
                        {needsAttention(c) && <Badge tone="attention">48h+</Badge>}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-ink-faint">
                        {c.code} · {c.revealed ? `Roll ${c.identity?.roll}` : "identity sealed"}
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-1">
                      {c.tags?.map((t) => (
                        <TagChip key={t} id={t} />
                      ))}
                    </span>
                    <span className="text-[14px]">{c.leadName ?? <span className="text-ink-faint">Unassigned</span>}</span>
                    <span className="text-[13.5px] text-ink-soft">{timeAgo(c.updatedAt)}</span>
                    <ChevronRight className="hidden h-4 w-4 text-ink-faint md:block" aria-hidden />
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

function Stat({ label, value, tone }: { label: string; value: number; tone?: "ink" | "amber" | "alarm" }) {
  const color = tone === "amber" ? "text-amber" : tone === "alarm" ? "text-alarm" : "text-ink";
  return (
    <div className="border-b border-r border-line px-5 py-4 last:border-r-0 sm:border-b-0">
      <dt className="text-[13px] text-ink-soft">{label}</dt>
      <dd className={cx("mt-1 font-display text-[30px] font-semibold leading-none", color)}>{value}</dd>
    </div>
  );
}
