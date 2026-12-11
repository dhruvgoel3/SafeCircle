"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Check, Clock, EyeOff, Fingerprint, Flag, Lightbulb, ListChecks, Lock, MessagesSquare, Plus, ScrollText, Sparkles, X } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import Chat from "@/components/Chat";
import Thread from "@/components/Thread";
import { Badge, CrisisPanel, ErrorNote, Spinner, TagChip } from "@/components/ui";
import { MoodTrend } from "@/components/Checkin";
import {
  cancelTask,
  humanReasons,
  isOverdue,
  leadAddTask,
  logAccess,
  postToThread,
  readStory,
  setCaseStatus,
  resolveFlag,
  takeCase,
  useCaseActionsForLead,
  useCheckins,
  useLiveDoc,
  useLogsForLead,
} from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { CIRCLE, circleById } from "@/lib/constants";
import { CATALOG, TaskKind } from "@/lib/plan";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { cx, formatDate, toDate } from "@/lib/helpers";
import type { ActionDoc, CaseDoc } from "@/lib/types";

type Tab = "actions" | "chat" | "log";

export default function LeadCase() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { item: c, loading } = useLiveDoc<CaseDoc>(["cases", id]);
  const { items: actions } = useCaseActionsForLead(id, !!profile);
  const { items: logs } = useLogsForLead(id, !!profile);
  const { items: checkins } = useCheckins(c?.studentUid);
  const [story, setStory] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("actions");
  const logged = useRef(false);

  useEffect(() => {
    if (!c || !profile || logged.current) return;
    logged.current = true;
    readStory(c.id).then(setStory).catch(() => setStory(""));
    logAccess({ caseId: c.id, studentUid: c.studentUid, actor: profile, what: "opened your case and read your story" });
  }, [c, profile]);

  if (loading) return <Spinner />;
  if (!c || !profile) return <p className="text-ink-soft">Case not found.</p>;

  const mine = c.leadUid === profile.uid;
  const display = c.revealed && c.identity ? c.identity.name : c.alias;

  return (
    <div className="animate-rise">
      <Link href="/lead/cases" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All cases
      </Link>

      <header className="mt-6 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold tracking-airy text-ink-faint">{c.code}</span>
            {c.revealed ? <Badge tone="good">Identity shared</Badge> : <Badge tone="sealed">Identity sealed</Badge>}
            {(c.urgent || c.risk === "high") && <Badge tone="urgent">High risk</Badge>}
            {humanReasons(c, actions)
              .filter((r) => r !== "High risk")
              .map((r) => (
                <Badge key={r} tone="attention">
                  {r}
                </Badge>
              ))}
            {c.status === "resolved" && <Badge tone="good">Resolved</Badge>}
          </div>
          <h1 className="mt-3 text-[40px] sm:text-[48px]">{display}</h1>
          <p className="mt-2 text-[14.5px] text-ink-soft">
            Opened {formatDate(c.createdAt, true)}
            {c.leadName ? ` · Wellbeing lead: ${c.leadName}` : " · Coordinated by SafeCircle AI"}
          </p>
        </div>
        <div className="flex gap-2">
          {!c.leadUid && (
            <button className="btn-primary" onClick={() => takeCase(c.id, profile)}>
              Step in on this case
            </button>
          )}
          {c.status !== "resolved" && (
            <button className="btn-quiet" onClick={() => setCaseStatus(c.id, "resolved")}>
              <Check className="h-4 w-4" aria-hidden /> Mark resolved
            </button>
          )}
          {c.status === "resolved" && (
            <button className="btn-quiet" onClick={() => setCaseStatus(c.id, "active")}>
              Reopen
            </button>
          )}
        </div>
      </header>

      <NextStep c={c} actions={actions} mine={mine} />

      {(c.urgent || c.risk === "high") && (
        <div className="mt-5">
          <CrisisPanel compact />
        </div>
      )}

      {c.plan && (
        <section className="mt-5 bg-forest p-6 text-white sm:p-7">
          <p className="flex items-center gap-2 text-[13px] font-semibold tracking-airy text-lime">
            <Sparkles className="h-4 w-4" aria-hidden /> SafeCircle AI{c.plan.engine === "rules" ? " (offline planner)" : ""} · risk {c.risk ?? "low"}
          </p>
          <p className="mt-2 max-w-[80ch] text-[16px] leading-relaxed text-white/90">{c.summary}</p>
          {c.riskReason && <p className="mt-2 text-[13.5px] text-white/65">Why this risk level: {c.riskReason}</p>}
          {!!c.removedDepts?.length && (
            <p className="mt-2 text-[13.5px] text-white/65">The student removed: {c.removedDepts.map((d) => circleById(d)?.name).join(", ")}</p>
          )}
        </section>
      )}

      <div className="mt-8 grid items-start gap-px bg-line xl:grid-cols-[minmax(0,1fr)_460px]">
        <div className="space-y-px">
          <section className="panel p-7">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[16px] font-semibold">
                <BookOpen className="h-4 w-4" aria-hidden /> Their story, told once
              </h2>
              <span className="text-[12.5px] text-ink-faint">Opening this was logged for the student</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.tags?.map((t) => (
                <TagChip key={t} id={t} />
              ))}
            </div>
            {story === null ? (
              <Spinner label="Opening story" />
            ) : (
              <p className="mt-5 max-w-prose whitespace-pre-wrap text-[19px] font-light leading-relaxed">{story || "No story text."}</p>
            )}
          </section>

          <div className="grid gap-px bg-line lg:grid-cols-2">
            <section className="panel p-7">
              <h2 className="flex items-center gap-2 text-[16px] font-semibold">
                <Lock className="h-4 w-4 text-ink-soft" aria-hidden /> Identity
              </h2>
              {c.revealed && c.identity ? (
                <dl className="mt-3 space-y-2 text-[14px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-faint">Name</dt>
                    <dd className="font-semibold">{c.identity.name}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-faint">Roll number</dt>
                    <dd className="font-semibold">{c.identity.roll}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-faint">Programme</dt>
                    <dd className="font-semibold">{c.identity.program}</dd>
                  </div>
                </dl>
              ) : (
                <div className="mt-4 bg-ink p-5 text-white">
                  <p className="flex items-center gap-2 font-semibold">
                    <EyeOff className="h-4 w-4" aria-hidden /> Sealed. Known as {c.alias}.
                  </p>
                  <p className="mt-1 text-[13px] text-white/70">
                    Tasks for the attendance office, tutor and hostel need the student&rsquo;s roll number. Those tasks wait automatically until the student shares it.
                  </p>
                </div>
              )}
            </section>

            <section className="panel p-7">
              <h2 className="text-[16px] font-semibold">Teams on this case</h2>
              <p className="text-[13px] text-ink-faint">Confirmed by the student. Lime dot: may read the story.</p>
              <div className="mt-2 flex justify-center">
                <CircleViz consent={c.consent} size={240} centerLabel={c.alias.split(" ")[0]} />
              </div>
            </section>
          </div>
          <section className="panel p-7" aria-labelledby="mood">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="mood" className="text-[16px] font-semibold">
                Daily check-ins
              </h2>
              <span className="text-[12.5px] text-ink-faint">Shared with the wellbeing lead only, never departments</span>
            </div>
            {checkins.length === 0 ? (
              <p className="mt-3 text-[14px] text-ink-faint">No check-ins yet.</p>
            ) : (
              <MoodTrend items={checkins} compact />
            )}
          </section>
        </div>

        <section className="bg-white xl:sticky xl:top-6">
          <div className="flex border-b border-line px-3" role="tablist">
            {(
              [
                ["actions", "Tasks", ListChecks, actions.length],
                ["chat", "Chat", MessagesSquare, 0],
                ["log", "Who viewed", ScrollText, logs.length],
              ] as const
            ).map(([k, label, Icon, n]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={cx(
                  "-mb-px flex items-center gap-1.5 border-b-2 px-3 py-4 text-[13.5px] font-medium tracking-airy",
                  tab === k ? "border-ink text-ink" : "border-transparent text-ink-faint hover:text-ink-soft"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden /> {label}
                {n > 0 && <span className="rounded-sm bg-lime px-1.5 text-[11px] font-semibold">{n}</span>}
              </button>
            ))}
          </div>
          <div key={tab} className="p-6 animate-fade-in">
            {tab === "actions" && <ActionsPanel c={c} actions={actions} by={profile.name ?? "Wellbeing lead"} />}
            {tab === "chat" && (
              <Chat
                caseId={c.id}
                me="lead"
                myName={profile.name ?? "Wellbeing lead"}
                emptyHint={`Start gently. ${c.alias} only sees your name.`}
                disabled={!mine}
                disabledHint="Step in on this case to message the student."
                quickReplies={[
                  `Hi, I'm ${profile.name}, the wellbeing lead. I've read everything you wrote, so you won't need to repeat it.`,
                  "How are you feeling today?",
                  "Some of your tasks are waiting for your roll number. Share it from Your identity whenever you're ready. Your story stays private.",
                  "I've sorted out the problem the team flagged. You'll see it move in your tracker.",
                ]}
              />
            )}
            {tab === "log" && (
              <ul className="divide-y divide-line text-[13.5px]">
                {logs.length === 0 && <li className="py-6 text-center text-ink-faint">No views yet.</li>}
                {[...logs]
                  .sort((a, b) => (toDate(b.at)?.getTime() ?? 0) - (toDate(a.at)?.getTime() ?? 0))
                  .map((l) => (
                    <li key={l.id} className="flex justify-between gap-3 py-2.5">
                      <span>
                        <span className="font-semibold">{l.actorName}</span> {l.what}
                      </span>
                      <span className="shrink-0 text-ink-faint">{formatDate(l.at, true)}</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function ActionsPanel({ c, actions, by }: { c: CaseDoc; actions: ActionDoc[]; by: string }) {
  const [open, setOpen] = useState(false);
  const rank: Record<string, number> = { open: 0, suggested: 1, blocked: 2, done: 3, cancelled: 4 };
  const sorted = [...actions].sort(
    (a, b) => Number(!!b.flagged) - Number(!!a.flagged) || Number(isOverdue(b)) - Number(isOverdue(a)) || rank[a.status] - rank[b.status]
  );

  return (
    <div>
      <p className="mb-4 text-[13px] text-ink-soft">Created by SafeCircle AI from the student&rsquo;s confirmed plan. You can override anything here.</p>
      {!open ? (
        <button className="btn-quiet mb-4 w-full" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden /> Add a task
        </button>
      ) : (
        <NewTask c={c} by={by} actions={actions} onDone={() => setOpen(false)} />
      )}

      {sorted.length === 0 ? (
        <p className="py-4 text-center text-[13.5px] text-ink-faint">No tasks yet. The student hasn&rsquo;t confirmed a plan.</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((a) => {
            const late = isOverdue(a);
            return (
              <li key={a.id} className={cx("p-4", a.flagged ? "border border-amber bg-amber-soft" : late ? "bg-alarm-soft" : "bg-paper", a.status === "cancelled" && "opacity-50")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-ink-faint">{circleById(a.department)?.name}</p>
                    <p className={cx("text-[14px] font-semibold", a.status === "cancelled" && "line-through")}>{a.title}</p>
                  </div>
                  {a.status === "done" ? (
                    <Badge tone="good">Done</Badge>
                  ) : a.status === "blocked" ? (
                    <Badge tone="sealed">Waiting</Badge>
                  ) : a.status === "cancelled" ? (
                    <Badge tone="neutral">Cancelled</Badge>
                  ) : a.status === "suggested" ? (
                    <Badge tone="attention">Suggested</Badge>
                  ) : late ? (
                    <Badge tone="urgent">Overdue</Badge>
                  ) : (
                    <Badge tone="neutral">In progress</Badge>
                  )}
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-faint">
                  {a.status === "done" ? (
                    `Done by ${a.doneBy ?? "department"} · ${formatDate(a.doneAt, true)}`
                  ) : a.status === "blocked" ? (
                    a.blockedReason === "identity" ? (
                      <>
                        <Fingerprint className="h-3.5 w-3.5" aria-hidden /> Waiting for the student&rsquo;s roll number
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5" aria-hidden /> After: {a.waitingFor?.join(", ")}
                      </>
                    )
                  ) : (
                    `Due ${a.reviewDate} · from ${a.createdBy ?? "SafeCircle AI"}`
                  )}
                </p>
                {a.status === "suggested" && <p className="mt-1 text-[12.5px] text-ink-soft">Suggested by {a.suggestedBy}. Waiting for the student to approve.</p>}
                {a.acceptedBy && a.status !== "done" && (
                  <p className="mt-1 text-[12.5px] text-ink-soft">
                    Accepted by {a.acceptedBy}
                    {a.waitingOnStudent ? " · waiting for the student's reply" : ""}
                  </p>
                )}
                {a.outcome && <p className="mt-2 border-l-2 border-lime pl-3 text-[13px]">{a.outcome}</p>}
                {(a.acceptedAt || a.lastUpdate) && <TaskThread a={a} />}
                {a.flagged && (
                  <p className="mt-2 flex items-start gap-1.5 text-[13px]">
                    <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" aria-hidden />
                    <span>
                      <span className="font-semibold">{a.flaggedBy}:</span> &ldquo;{a.flagReason}&rdquo;
                    </span>
                  </p>
                )}
                {(a.status === "open" || a.status === "blocked") && (
                  <div className="mt-3 flex flex-wrap gap-2 text-[12.5px]">
                    {a.flagged && (
                      <button className="chip border border-ink bg-white py-1" onClick={() => resolveFlag(a.id)}>
                        <Check className="h-3 w-3" aria-hidden /> Mark flag handled
                      </button>
                    )}
                    {a.status === "blocked" && (
                      <button
                        className="chip border border-line-strong bg-white py-1"
                        onClick={() => updateDoc(doc(db, "actions", a.id), { status: "open", blockedReason: null })}
                      >
                        Start it now
                      </button>
                    )}
                    <button className="chip border border-line-strong bg-white py-1" onClick={() => cancelTask(a.id)}>
                      <X className="h-3 w-3" aria-hidden /> Cancel task
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function TaskThread({ a }: { a: ActionDoc }) {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  return (
    <div className="mt-2">
      <button className="text-[12.5px] font-semibold underline-offset-4 hover:underline" onClick={() => setOpen((x) => !x)}>
        {open ? "Hide conversation" : "Conversation on this task"}
      </button>
      {open && (
        <>
          <Thread actionId={a.id} viewer="lead" />
          <form
            className="mt-2 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!text.trim()) return;
              await postToThread(a, "lead", "note", profile?.name ?? "Wellbeing lead", text.trim());
              setText("");
            }}
          >
            <input className="field bg-white py-2 text-[13.5px]" placeholder="Note to the team and student…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Note on this task" />
            <button className="btn-quiet shrink-0 px-3 py-2 text-[13px]">Post</button>
          </form>
        </>
      )}
    </div>
  );
}

function NewTask({ c, by, actions, onDone }: { c: CaseDoc; by: string; actions: ActionDoc[]; onDone: () => void }) {
  const [kind, setKind] = useState<TaskKind>(CATALOG[0].kind);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cat = CATALOG.find((x) => x.kind === kind)!;
  const member = circleById(cat.dept)!;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await leadAddTask(c, kind, note.trim(), by, actions);
      onDone();
    } catch (err: any) {
      setError(err?.code === "permission-denied" ? "Blocked by the security rules." : err?.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 space-y-4 border border-ink p-5 animate-fade-in">
      <div>
        <label htmlFor="kind" className="label">
          Task
        </label>
        <select id="kind" className="field" value={kind} onChange={(e) => setKind(e.target.value as TaskKind)}>
          {CIRCLE.map((m) => (
            <optgroup key={m.id} label={m.name}>
              {CATALOG.filter((x) => x.dept === m.id).map((x) => (
                <option key={x.kind} value={x.kind}>
                  {x.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="mt-1 text-[12.5px] text-ink-soft">
          {member.access === "story" ? "This team can read the story." : "This team sees the task only, never the story."}
          {member.needsIdentity && !c.revealed ? " It will wait until the student shares their roll number." : ""}
          {!c.consent[cat.dept] ? ` ${member.name} will be added to the case.` : ""}
        </p>
      </div>
      <div>
        <label htmlFor="note" className="label">
          Note for the team (optional)
        </label>
        <textarea id="note" rows={2} className="field" placeholder="Practical details only. Nothing from the story." value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <ErrorNote>{error}</ErrorNote>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Adding…" : "Add task"}
        </button>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function NextStep({ c, actions, mine }: { c: CaseDoc; actions: ActionDoc[]; mine: boolean }) {
  const reasons = humanReasons(c, actions);
  const live = actions.filter((a) => a.status !== "cancelled");
  const done = live.filter((a) => a.status === "done").length;
  let text: string;
  if (c.status === "resolved") text = "This case is resolved. The student can still message you, and you can reopen it at any time.";
  else if (reasons.includes("High risk") && !c.leadUid) text = "High risk. Step in now and message the student. The AI's tasks are already running in parallel.";
  else if (reasons.includes("Flagged by a department")) text = "A department needs a decision. Read the flag in Tasks, sort it out, then mark it handled, or cancel and add a better task.";
  else if (reasons.includes("Task overdue")) text = "A task is past its deadline. Nudge the department, or cancel it and add an alternative.";
  else if (reasons.includes("Student asked for a person") && !mine) text = "The student asked for a person. Step in and say hello in Chat.";
  else if (!c.leadUid) text = `Nothing needed from you. SafeCircle AI is coordinating ${live.length} task${live.length === 1 ? "" : "s"}; ${done} done.`;
  else if (done < live.length) text = `Waiting on departments: ${done} of ${live.length} tasks done. Blocked tasks start automatically.`;
  else text = "Every task is done. Check in with the student, then mark the case resolved.";
  return (
    <p className="mt-6 flex items-start gap-3 bg-lime px-5 py-4 text-[14.5px] text-ink" role="status">
      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>
        <span className="font-semibold">Next step: </span>
        {text}
      </span>
    </p>
  );
}
