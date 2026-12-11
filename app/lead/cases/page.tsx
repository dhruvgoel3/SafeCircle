"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLeadData } from "@/lib/lead-context";
import { PageHead } from "@/components/DashShell";
import { Badge, Empty, Spinner, TagChip } from "@/components/ui";
import { cx, needsAttention, timeAgo, toDate } from "@/lib/helpers";
import type { CaseDoc } from "@/lib/types";

type Filter = "open" | "mine" | "unassigned" | "attention" | "urgent" | "resolved";


export default function LeadHome() {
  const { profile } = useAuth();
  const { cases: items, loading, error } = useLeadData();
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
      <PageHead
        eyebrow="Case queue"
        title="Every student who reached out"
        help="Urgent first, then unassigned, then anything untouched for 48 hours, so nobody waits in silence."
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
            <ul key={filter} className="stagger divide-y divide-line border-b border-line">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/lead/case/${c.id}`}
                    className="group grid gap-2 px-4 py-5 transition-colors hover:bg-paper md:grid-cols-[1.5fr_1.2fr_1fr_0.8fr_24px] md:items-center md:gap-4"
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
