"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useStudentData } from "@/lib/student-context";
import { markSeen } from "@/lib/data";
import { PageHead } from "@/components/DashShell";
import { Empty, Spinner } from "@/components/ui";
import Chat from "@/components/Chat";
import { cx, timeAgo } from "@/lib/helpers";

export default function Messages() {
  const { cases, loading, inbox } = useStudentData();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("case");
    if (!active && cases.length) setActive(fromUrl && cases.some((c) => c.id === fromUrl) ? fromUrl : inbox.find((e) => e.unread)?.caseId ?? cases[0].id);
  }, [cases, inbox, active]);

  useEffect(() => {
    if (active) markSeen(active);
  }, [active, inbox.find((e) => e.caseId === active)?.count]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Spinner />;
  const c = cases.find((x) => x.id === active);

  return (
    <div>
      <PageHead eyebrow="Messages" title="Talk with your Circle Lead" help="One conversation per case. Your Circle Lead only knows you by your alias until you choose otherwise." />
      {cases.length === 0 ? (
        <Empty
          title="No conversations yet"
          body="Once you share a case, your Circle Lead will message you here."
          action={
            <Link href="/student/new" className="btn-primary">
              Tell your story
            </Link>
          }
        />
      ) : (
        <div className="grid min-h-[560px] gap-px bg-line lg:grid-cols-[320px_minmax(0,1fr)]">
          <ul className="stagger bg-paper" aria-label="Conversations">
            {cases.map((x) => {
              const e = inbox.find((i) => i.caseId === x.id);
              const on = x.id === active;
              return (
                <li key={x.id}>
                  <button
                    onClick={() => setActive(x.id)}
                    className={cx("flex w-full gap-3 border-b border-line px-5 py-4 text-left transition-colors", on ? "bg-white" : "hover:bg-[#efefea]")}
                    aria-current={on}
                  >
                    <span className={cx("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", e?.unread ? "bg-ink animate-pulse-ring" : "bg-transparent")} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14.5px] font-semibold">{x.leadName ?? "Waiting for a Circle Lead"}</span>
                        {!!e?.unread && <span className="chip bg-ink text-white">{e.unread}</span>}
                      </span>
                      <span className="block truncate text-[12.5px] text-ink-faint">{x.code}</span>
                      <span className="mt-1 block truncate text-[13.5px] text-ink-soft">{e?.last ? e.last.text : "No messages yet"}</span>
                      {e?.last && <span className="block text-[12px] text-ink-faint">{timeAgo(e.last.at)}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <section className="bg-white p-6 sm:p-7">
            {c ? (
              <div key={c.id} className="flex h-full flex-col animate-fade-in">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <div>
                    <p className="text-[16px] font-semibold">{c.leadName ?? "Your Circle Lead"}</p>
                    <p className="truncate text-[13px] text-ink-faint">
                      {c.code}: {c.title}
                    </p>
                  </div>
                  <Link href={`/student/case/${c.id}`} className="link text-[13.5px]">
                    Open case
                  </Link>
                </div>
                <Chat
                  caseId={c.id}
                  me="student"
                  myName={c.alias}
                  emptyHint={c.leadName ? `Say hello to ${c.leadName}. They only know you as ${c.alias}.` : "Your Circle Lead will message you here soon. You can write first if you like."}
                />
              </div>
            ) : (
              <p className="flex items-center gap-2 text-ink-faint">
                <MessageCircle className="h-4 w-4" aria-hidden /> Choose a conversation.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
