"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Clock, Flag, Fingerprint, Hand, HelpCircle, MessageSquarePlus, MessagesSquare, Sparkles, Users } from "lucide-react";
import Thread from "@/components/Thread";
import { CATALOG, OUTCOME_TEMPLATES, TaskKind } from "@/lib/plan";
import { useAuth } from "@/lib/auth";
import { acceptTask, completeTask, flagTask, isOverdue, logAccess, postToThread, readStory, suggestTask } from "@/lib/data";
import { CIRCLE, circleById } from "@/lib/constants";
import Link from "next/link";
import { Badge, Empty, Spinner } from "@/components/ui";
import { PageHead } from "@/components/DashShell";
import ViewProgress, { ProgressBar } from "@/components/ViewProgress";
import { useDeptData } from "@/lib/dept-context";
import type { CaseProgress } from "@/lib/data";
import { cx, formatDate, timeAgo, toDate } from "@/lib/helpers";
import type { ActionDoc } from "@/lib/types";

/** New Cases / In Progress: high priority pinned, then first-in first-out. */
export default function DeptTasks({ view }: { view: "new" | "progress" }) {
  const { profile } = useAuth();
  const { tasks, progress, loading } = useDeptData();
  const t = (a: ActionDoc) => toDate((a as any).receivedAt ?? a.createdAt)?.getTime() ?? 0;
  const high = (a: ActionDoc) => ((a as any).priority === "high" || progress.find((p) => p.id === a.caseId)?.priority === "high" ? 1 : 0);
  const list = tasks
    .filter((a) => (view === "new" ? a.status === "open" && !a.acceptedAt : (a.status === "open" && a.acceptedAt) || a.status === "blocked"))
    .sort((a, b) => high(b) - high(a) || t(a) - t(b));

  useEffect(() => {
    if (!profile) return;
    list.filter((a) => a.status === "open").forEach((a) => {
      const key = `seen-${a.id}-${profile.uid}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: `received the task “${a.title}”` });
      }
    });
  }, [list.length, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Spinner />;
  return (
    <div>
      <PageHead
        eyebrow={circleById(profile?.department ?? "")?.name}
        title={view === "new" ? "New cases" : "In progress"}
        help={
          view === "new"
            ? "High-priority cases (flagged by SafeCircle AI) are pinned to the top, then oldest first. Accept a task to claim it; flag it if it needs a human."
            : "Tasks you've accepted, plus tasks waiting on another department. If the other team runs late, SafeCircle AI reminds them automatically."
        }
      />
      {list.length === 0 ? (
        <Empty title={view === "new" ? "No new cases" : "Nothing in progress"} body={view === "new" ? "New tasks from SafeCircle AI appear here instantly." : "Accept a new case to start working on it."} />
      ) : (
        <ul className="stagger space-y-3">
          {list.map((a) => (
            <TaskCard key={a.id} a={a} canReadStory={circleById(profile?.department ?? "")?.access === "story"} p={progress.find((x) => x.id === a.caseId)} high={!!high(a)} />
          ))}
        </ul>
      )}
    </div>
  );
}

export function TaskCard({ a, canReadStory, p, high }: { a: ActionDoc; canReadStory: boolean; p?: CaseProgress; high?: boolean }) {
  const { profile } = useAuth();
  const member = circleById(profile?.department ?? "");
  const me = profile?.name ?? "Department";
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const [storyError, setStoryError] = useState("");
  const [panel, setPanel] = useState<null | "done" | "update" | "ask" | "suggest" | "flag">(null);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<TaskKind | "">("");
  const [showThread, setShowThread] = useState(false);
  const late = isOverdue(a);
  const stage = a.status === "done" ? 3 : a.acceptedAt ? (a.lastUpdate ? 2 : 1) : 0;

  function open(p: typeof panel) {
    setPanel((x) => (x === p ? null : p));
    setText(p === "done" && a.kind ? OUTCOME_TEMPLATES[a.kind as TaskKind] ?? "" : "");
    setKind("");
  }

  async function run(fn: () => Promise<any>, log?: string) {
    if (!profile) return;
    setBusy(true);
    try {
      await fn();
      if (log) await logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: log });
      setPanel(null);
      setText("");
    } finally {
      setBusy(false);
    }
  }

  const accept = () => run(() => acceptTask(a, me), `accepted the task “${a.title}”`);
  const submit = () => {
    const t = text.trim();
    if (panel === "done") return run(() => completeTask(a, me, t), `completed “${a.title}”`);
    if (panel === "update") return run(() => postToThread(a, "dept", "update", me, t));
    if (panel === "ask") return run(() => postToThread(a, "dept", "question", me, t), `asked you a question about “${a.title}”`);
    if (panel === "flag") return run(() => flagTask(a, t, me));
    if (panel === "suggest" && kind) return run(() => suggestTask(a, kind, t, me, member?.name ?? "Department"));
  };

  async function openStory() {
    if (!profile) return;
    setStoryError("");
    try {
      const s = await readStory(a.caseId);
      setStory(s);
      logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: "read your story" });
    } catch {
      setStoryError("The student hasn't shared their story with your team.");
    }
  }

  const PANEL: Record<string, { label: string; hint: string; cta: string; min: number }> = {
    done: { label: "Note for the student", hint: "They see this in their tracker. Fill in the brackets.", cta: "Mark done and notify", min: 5 },
    update: { label: "Progress update", hint: "The student and the wellbeing lead see this. Keep it practical.", cta: "Post update", min: 3 },
    ask: { label: "Your question for the student", hint: "They're asked on their case page and can reply anonymously.", cta: "Send question", min: 5 },
    flag: { label: "What's blocking you?", hint: "The wellbeing lead steps in. The student isn't told.", cta: "Flag for the wellbeing lead", min: 5 },
    suggest: { label: "Why should this team help? (the student reads this)", hint: "It goes to the student to approve. That team sees nothing until they do.", cta: "Send suggestion to the student", min: 10 },
  };

  return (
    <li className={cx("p-6 sm:p-7", late ? "bg-alarm-soft" : "bg-paper")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {high && <Badge tone="urgent">High priority</Badge>}
            <Link href={`/dept/story/${a.caseId}`} className="text-[13px] font-semibold underline underline-offset-4">
              Story {p?.code ?? "details"}
            </Link>
            <p className="text-[13px] font-semibold tracking-airy text-ink-soft">{a.studentLabel.includes("sealed") ? "Anonymous student" : a.studentLabel}</p>
            <span className="text-[12.5px] text-ink-faint">{timeAgo((a as any).receivedAt ?? a.createdAt)}</span>
            {late && <Badge tone="urgent">Overdue, escalated</Badge>}
            {a.flagged && <Badge tone="attention">Flagged for a human</Badge>}
            {a.waitingOnStudent && <Badge tone="sealed">Waiting for the student&rsquo;s reply</Badge>}
            {a.status === "open" && !a.acceptedAt && <Badge tone="good">New</Badge>}
          </div>
          <h2 className="mt-1.5 text-[22px] font-light leading-snug">{a.title}</h2>
          {a.note && <p className="mt-2 max-w-[62ch] text-[14.5px] text-ink-soft">{a.note}</p>}
          {a.status === "blocked" && (
            <p className="mt-3 inline-flex items-center gap-2 bg-white px-3 py-2 text-[13.5px]">
              {a.blockedReason === "identity" ? (
                <>
                  <Fingerprint className="h-4 w-4" aria-hidden /> Starts when the student shares their roll number
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4" aria-hidden /> Starts after: {a.waitingFor?.join(", ") || "another team's task"}
                </>
              )}
            </p>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-faint">
            {a.createdBy === "SafeCircle AI" && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
            From {a.suggestedBy ? `${a.suggestedBy} (approved by the student)` : a.createdBy}, {formatDate(a.createdAt)}. Due {a.reviewDate}.
          </p>
        </div>
        {a.status === "open" && !a.acceptedAt && (
          <button className="btn-primary" onClick={accept} disabled={busy}>
            <Hand className="h-4 w-4" aria-hidden /> {busy ? "Saving…" : "Accept task"}
          </button>
        )}
        {a.status === "done" && <Badge tone="good">Done {formatDate(a.doneAt)}</Badge>}
      </div>

      {a.acceptedAt && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ProgressBar p={p} />
          <ViewProgress p={p} myDept={a.department} />
        </div>
      )}
      {a.status !== "blocked" && (
        <ol className="mt-5 grid grid-cols-4 gap-1.5" aria-label="Task progress">
          {["Received", "Accepted", "In progress", "Done"].map((l, i) => (
            <li key={l}>
              <div className={cx("h-[3px]", i <= stage ? "bg-ink" : "bg-line-strong")} />
              <p className={cx("mt-1.5 text-[12px] font-semibold", i <= stage ? "text-ink" : "text-ink-faint")}>
                {l}
                {i === 1 && a.acceptedBy ? ` by ${a.acceptedBy}` : ""}
              </p>
            </li>
          ))}
        </ol>
      )}

      {a.status === "done" && a.outcome && (
        <p className="mt-4 border-l-2 border-lime bg-white px-4 py-3 text-[14px]">
          <span className="font-semibold">Told the student: </span>
          {a.outcome}
        </p>
      )}
      {a.flagged && a.flagReason && <p className="mt-3 text-[13.5px]">Your flag: &ldquo;{a.flagReason}&rdquo;</p>}

      {a.status === "open" && a.acceptedAt && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => open("done")} disabled={busy}>
            <Check className="h-4 w-4" aria-hidden /> Mark done
          </button>
          <button className="btn-quiet" onClick={() => open("update")}>
            <MessageSquarePlus className="h-4 w-4" aria-hidden /> Post update
          </button>
          <button className="btn-quiet" onClick={() => open("ask")}>
            <HelpCircle className="h-4 w-4" aria-hidden /> Ask the student
          </button>
          <button className="btn-quiet" onClick={() => open("suggest")}>
            <Users className="h-4 w-4" aria-hidden /> Suggest another team
          </button>
          {!a.flagged && (
            <button className="btn-ghost" onClick={() => open("flag")}>
              <Flag className="h-4 w-4" aria-hidden /> Needs a human
            </button>
          )}
        </div>
      )}
      {a.status === "open" && !a.acceptedAt && !a.flagged && (
        <button className="btn-ghost mt-4" onClick={() => open("flag")}>
          <Flag className="h-4 w-4" aria-hidden /> We can&rsquo;t do this: needs a human
        </button>
      )}

      {panel && (
        <div className="mt-4 border border-ink bg-white p-5 animate-fade-in">
          {panel === "suggest" && (
            <div className="mb-4">
              <label htmlFor={`k-${a.id}`} className="label">
                Task for another team
              </label>
              <select id={`k-${a.id}`} className="field" value={kind} onChange={(e) => setKind(e.target.value as TaskKind)}>
                <option value="">Choose a task…</option>
                {CIRCLE.filter((m) => m.id !== profile?.department).map((m) => (
                  <optgroup key={m.id} label={m.name}>
                    {CATALOG.filter((x) => x.dept === m.id).map((x) => (
                      <option key={x.kind} value={x.kind}>
                        {x.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}
          <label htmlFor={`t-${a.id}`} className="label">
            {PANEL[panel].label}
          </label>
          <textarea id={`t-${a.id}`} rows={3} className="field" value={text} onChange={(e) => setText(e.target.value)} />
          <p className="mt-1.5 text-[12.5px] text-ink-faint">{PANEL[panel].hint}</p>
          <div className="mt-3 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setPanel(null)}>
              Cancel
            </button>
            <button className="btn-primary" disabled={busy || text.trim().length < PANEL[panel].min || (panel === "suggest" && !kind) || (panel === "done" && text.includes("["))} onClick={submit}>
              {busy ? "Saving…" : PANEL[panel].cta}
            </button>
          </div>
          {panel === "done" && text.includes("[") && <p className="mt-2 text-right text-[12.5px] text-amber">Fill in the [brackets] first.</p>}
        </div>
      )}

      {(a.lastUpdate || a.acceptedAt) && (
        <div className="mt-5 border-t border-line pt-4">
          <button onClick={() => setShowThread((x) => !x)} className="link inline-flex items-center gap-2 text-[14px]">
            <MessagesSquare className="h-4 w-4" aria-hidden /> {showThread ? "Hide" : "Show"} updates and replies
          </button>
          {!showThread && a.lastUpdate && <p className="mt-2 truncate text-[13.5px] text-ink-soft">Latest: {a.lastUpdate}</p>}
          {showThread && <Thread actionId={a.id} viewer="dept" />}
        </div>
      )}

      {canReadStory && a.status !== "blocked" && (
        <div className="mt-5 border-t border-line pt-4">
          {story === null ? (
            <button onClick={openStory} className="link inline-flex items-center gap-2 text-[14px]">
              <BookOpen className="h-4 w-4" aria-hidden /> Read the story shared with your team
            </button>
          ) : (
            <div className="bg-white p-5">
              <p className="text-[12.5px] font-semibold tracking-airy text-ink-soft">Shared with your team by the student. This view was logged for them.</p>
              <p className="mt-2 whitespace-pre-wrap text-[17px] font-light leading-relaxed">{story}</p>
            </div>
          )}
          {storyError && <p className="mt-2 text-[13.5px] text-ink-faint">{storyError}</p>}
        </div>
      )}
    </li>
  );
}
