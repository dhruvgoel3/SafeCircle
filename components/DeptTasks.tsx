"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, BookOpen, Check, Clock, Flag, Fingerprint, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { completeTask, flagTask, isOverdue, logAccess, readStory, useDeptActions } from "@/lib/data";
import { circleById } from "@/lib/constants";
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
  const list = view === "open" ? open : view === "waiting" ? waiting : done;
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
        <Stat label="Waiting to start" value={waiting.length} />
        <Stat label="To do" value={open.length} />
        <Stat label="Overdue" value={overdue} />
        <Stat label="Average time to done" value={avg === null ? "–" : avg < 1 ? `${Math.round(avg * 60)} min` : `${avg.toFixed(1)} h`} />
      </dl>

      <div className="mt-10">
        <h2 className="mb-1 text-[20px] font-medium">{view === "open" ? "To do" : view === "waiting" ? "Waiting to start" : "Completed"}</h2>
        <p className="mb-5 text-[14px] text-ink-soft">
          {view === "open"
            ? "Sorted by deadline. Overdue tasks are escalated to the wellbeing lead automatically."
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
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const [storyError, setStoryError] = useState("");
  const [flagging, setFlagging] = useState(false);
  const [reason, setReason] = useState("");
  const late = isOverdue(a);

  async function done() {
    if (!profile) return;
    setBusy(true);
    await completeTask(a, profile.name ?? "Department");
    await logAccess({ caseId: a.caseId, studentUid: a.studentUid, actor: profile, what: `completed “${a.title}”` });
    setBusy(false);
  }

  async function flag() {
    if (!profile || reason.trim().length < 5) return;
    setBusy(true);
    await flagTask(a, reason.trim(), profile.name ?? "Department");
    setBusy(false);
    setFlagging(false);
  }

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

  return (
    <li className={cx("p-6 sm:p-7", late ? "bg-alarm-soft" : "bg-paper")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[13px] font-semibold tracking-airy text-ink-soft">{a.studentLabel}</p>
            {late && <Badge tone="urgent">Overdue, escalated</Badge>}
            {a.flagged && <Badge tone="attention">Flagged for a human</Badge>}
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
            From {a.createdBy}, {formatDate(a.createdAt)}. Due {a.reviewDate}.
          </p>
          {a.flagged && a.flagReason && <p className="mt-2 text-[13.5px]">Your note: &ldquo;{a.flagReason}&rdquo;</p>}
        </div>
        {a.status === "done" ? (
          <Badge tone="good">Done {formatDate(a.doneAt)}</Badge>
        ) : a.status === "open" ? (
          <div className="flex flex-col items-stretch gap-2">
            <button className="btn-primary" onClick={done} disabled={busy}>
              <Check className="h-4 w-4" aria-hidden /> {busy ? "Saving…" : "Mark done"}
            </button>
            {!a.flagged && (
              <button className="btn-ghost text-[13.5px]" onClick={() => setFlagging((f) => !f)}>
                <Flag className="h-4 w-4" aria-hidden /> Needs a human
              </button>
            )}
          </div>
        ) : null}
      </div>

      {flagging && (
        <div className="mt-5 border-t border-line pt-4 animate-fade-in">
          <label htmlFor={`f-${a.id}`} className="label">
            What&rsquo;s the problem? The wellbeing lead will step in.
          </label>
          <textarea id={`f-${a.id}`} rows={2} className="field bg-white" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: no free rooms in another block this week" />
          <div className="mt-3 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setFlagging(false)}>
              Cancel
            </button>
            <button className="btn-primary" disabled={busy || reason.trim().length < 5} onClick={flag}>
              <AlertTriangle className="h-4 w-4" aria-hidden /> Flag for the wellbeing lead
            </button>
          </div>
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
