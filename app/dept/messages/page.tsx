"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDeptData } from "@/lib/dept-context";
import { postToThread } from "@/lib/data";
import { PageHead } from "@/components/DashShell";
import Thread from "@/components/Thread";
import { Empty } from "@/components/ui";
import { cx, formatDate, toDate } from "@/lib/helpers";

/** Gmail-style inbox: SafeCircle AI notices plus every conversation on this team's tasks. */
export default function Messages() {
  const { profile } = useAuth();
  const { tasks, progress, notices } = useDeptData();
  const code = (caseId: string) => progress.find((p) => p.id === caseId)?.code ?? "";
  const rows = [
    ...notices.map((n) => ({ id: `n-${n.id}`, from: n.from, subject: n.subject, preview: n.text, at: n.at, kind: "notice" as const, n })),
    ...tasks
      .filter((a) => a.lastUpdate)
      .map((a) => ({ id: a.id, from: a.waitingOnStudent ? "Waiting for the student" : "Student and team", subject: `Story ${code(a.caseId)}: ${a.title}`, preview: a.lastUpdate!, at: a.lastUpdateAt, kind: "task" as const, a })),
  ].sort((x, y) => (toDate(y.at)?.getTime() ?? 0) - (toDate(x.at)?.getTime() ?? 0));
  const [sel, setSel] = useState<string | null>(null);
  const cur = rows.find((r) => r.id === sel) ?? rows[0];
  const [text, setText] = useState("");

  return (
    <div>
      <PageHead eyebrow="Messages" title="Inbox" help="Reminders from SafeCircle AI and every conversation with students on your tasks." />
      {rows.length === 0 ? (
        <Empty title="No messages" body="Conversations on your tasks and reminders from SafeCircle AI appear here." />
      ) : (
        <div className="grid min-h-[480px] gap-px bg-line lg:grid-cols-[360px_minmax(0,1fr)]">
          <ul className="bg-paper">
            {rows.map((r) => (
              <li key={r.id}>
                <button onClick={() => setSel(r.id)} className={cx("block w-full border-b border-line px-4 py-3 text-left", cur?.id === r.id ? "bg-white" : "hover:bg-[#efefea]")}>
                  <span className="flex items-center justify-between gap-2 text-[13px] font-semibold">
                    <span className="flex items-center gap-1.5">
                      {r.kind === "notice" && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
                      {r.from}
                    </span>
                    <span className="font-normal text-ink-faint">{formatDate(r.at)}</span>
                  </span>
                  <span className="block truncate text-[14px]">{r.subject}</span>
                  <span className="block truncate text-[13px] text-ink-soft">{r.preview}</span>
                </button>
              </li>
            ))}
          </ul>
          <section className="bg-white p-6">
            {cur?.kind === "notice" ? (
              <>
                <p className="text-[13px] font-semibold text-ink-faint">{cur.from} · {formatDate(cur.at, true)}</p>
                <h2 className="mt-1 text-[22px] font-light">{cur.subject}</h2>
                <p className="mt-4 whitespace-pre-wrap text-[15px]">{cur.preview}</p>
              </>
            ) : cur?.kind === "task" ? (
              <>
                <h2 className="text-[20px] font-light">{cur.subject}</h2>
                <Thread actionId={cur.a.id} viewer="dept" />
                {cur.a.status !== "done" && (
                  <form
                    className="mt-4 flex gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!text.trim() || !profile) return;
                      await postToThread(cur.a, "dept", "update", profile.name ?? "Department", text.trim());
                      setText("");
                    }}
                  >
                    <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply to the student…" aria-label="Reply" />
                    <button className="btn-primary shrink-0">Send</button>
                  </form>
                )}
              </>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
