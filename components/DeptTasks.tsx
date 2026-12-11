"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Clock, Flag, Fingerprint, Hand, HelpCircle, MessageSquarePlus, MessagesSquare, Sparkles, Users } from "lucide-react";
import Thread from "@/components/Thread";
import { CATALOG, OUTCOME_TEMPLATES, TaskKind } from "@/lib/plan";
import { useAuth } from "@/lib/auth";
import { acceptTask, completeTask, flagTask, isOverdue, logAccess, postToThread, readStory, suggestTask, useDeptActions } from "@/lib/data";
import { CIRCLE, circleById } from "@/lib/constants";
import { Badge, Empty, Spinner, Stat } from "@/components/ui";
import RoleIntro from "@/components/RoleIntro";
import { cx, formatDate, toDate } from "@/lib/helpers";
import type { ActionDoc } from "@/lib/types";

export default function DeptTasks({ view }: { view: "open" | "waiting" | "done" }) {
  const { profile } = useAuth();
  const member = circleById(profile?.department ?? "");
  const { items, loading, error } = useDeptActions(profile?.department);

  // Most urgent first: overdue, then by deadline.
  const due = (a: ActionDoc) => toDate(a.dueAt)?.getTime() ?? toDate(a.createdAt)?.getTime() ?? 0;
  const open = items.filter((a) => a.status === "open").sort((a, b) => due(a) - due(b));
  const waiting = items.filter((a) => a.status === "blocked").sort((a, b) => due(a) - due(b));
  const done = items.filter((a) => a.status === "done").sort((a, b) => (toDate(b.doneAt)?.getTime() ?? 0) - (toDate(a.doneAt)?.getTime() ?? 0));
  const fresh = open.filter((a) => !a.acceptedAt);
  const working = open.filter((a) => a.acceptedAt);
  const list = view === "open" ? [...fresh, ...working] : view === "waiting" ? waiting : done;
  const overdue = open.filter(isOverdue).length;
  const times = done
    .map((a) => (toDate(a.doneAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
    .filter((x) => x > 0);
  const avg = times.length ? times.reduce((s, x) => s + x, 0) / times.length / 3600e3 : null;

  // Each newly seen task is logged once, so the student knows their task reached this team.
  useEffect(() => {
    if (!profile) return;
    open.forEach((a) => {
      const key = `seen-${a.id}-${profile.uid}`;
      if (typeof window !== "undefined" && !sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: `received the task “${a.title}”` });
      }
    });
  }, [open.length, profile]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      {view === "open" && <RoleIntro
        id={`dept-${profile?.department}`}
        role="Department"
        title={member?.access === "story" ? "You act on tasks, and may read a story the student chose to share with you." : "You act on tasks. You never see why: that stays private."}
        steps={
          member?.access === "story"
            ? ["SafeCircle AI turns a student's story into tasks and sends yours here.", "Open their story so they needn't repeat it. They see that you did.", "Press Mark done. Anything waiting on you starts automatically. Stuck? Flag it for a human."]
            : ["SafeCircle AI turns a student's story into tasks and sends yours here.", "You see the student's name, roll number and the task. Nothing else.", "Press Mark done. Anything waiting on you starts automatically. Stuck? Flag it for a human."]
        }
      />}

      <header>
        <p className="eyebrow">{profile?.name}</p>
        <h1 className="mt-2 text-[40px] sm:text-[50px]">{member?.name ?? "Department"}</h1>
        <p className="mt-2 max-w-[60ch] text-[15px] text-ink-soft">
          {member?.access === "story"
            ? "You'll see a student's story only when they have placed you in their circle."
            : "You receive tasks only. Students' stories stay private, by design."}
        </p>
      </header>

      <dl className="stagger mt-8 grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
        <Stat label="New, to accept" value={fresh.length} />
        <Stat label="In progress" value={working.length} />
        <Stat label="Overdue" value={overdue} />
        <Stat label="Average time to done" value={avg === null ? "–" : avg < 1 ? `${Math.round(avg * 60)} min` : `${avg.toFixed(1)} h`} />
      </dl>

      <div className="mt-10">
        <h2 className="mb-1 text-[20px] font-medium">{view === "open" ? "To do" : view === "waiting" ? "Waiting to start" : "Completed"}</h2>
        <p className="mb-5 text-[14px] text-ink-soft">
          {view === "open"
            ? "New tasks first: accept them so the student sees someone has it. Then by deadline. Overdue tasks escalate to the wellbeing lead automatically."
            : view === "waiting"
              ? "These start by themselves when the task they depend on is done, or when the student shares their roll number. Nothing to do yet."
              : "Everything your team has finished."}
        </p>
        {loading ? (
          <Spinner />
        ) : error ? (
          <p className="text-alarm">{error}</p>
        ) : list.length === 0 ? (
          <Empty
            title={view === "open" ? "Nothing to do right now" : view === "waiting" ? "Nothing waiting" : "Nothing completed yet"}
            body={view === "open" ? "When SafeCircle AI sends your team a task, it appears here instantly." : view === "waiting" ? "Tasks that depend on another team show up here first." : "Tasks you mark as done will be listed here."}
          />
        ) : (
          <ul key={view} className="stagger space-y-px bg-line">
            {list.map((a) => (
              <TaskCard key={a.id} a={a} canReadStory={member?.access === "story"} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function TaskCard({ a, canReadStory }: { a: ActionDoc; canReadStory: boolean }) {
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
            <p className="text-[13px] font-semibold tracking-airy text-ink-soft">{a.studentLabel}</p>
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
