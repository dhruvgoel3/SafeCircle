"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Check, EyeOff, Lightbulb, ListChecks, Lock, MessagesSquare, Plus, ScrollText } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import Chat from "@/components/Chat";
import { Badge, CrisisPanel, ErrorNote, Spinner, TagChip } from "@/components/ui";
import { MoodTrend } from "@/components/Checkin";
import {
  createAction,
  logAccess,
  readStory,
  setCaseStatus,
  takeCase,
  useCaseActionsForLead,
  useCheckins,
  useLiveDoc,
  useLogsForLead,
} from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { CIRCLE, DeptId, circleById } from "@/lib/constants";
import { cx, formatDate, needsAttention, toDate } from "@/lib/helpers";
import type { CaseDoc } from "@/lib/types";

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
        <ArrowLeft className="h-4 w-4" aria-hidden /> Case queue
      </Link>

      <header className="mt-6 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold tracking-airy text-ink-faint">{c.code}</span>
            {c.revealed ? <Badge tone="good">Identity shared</Badge> : <Badge tone="sealed">Identity sealed</Badge>}
            {c.urgent && <Badge tone="urgent">Urgent</Badge>}
            {needsAttention(c) && <Badge tone="attention">Untouched 48h+</Badge>}
            {c.status === "resolved" && <Badge tone="good">Resolved</Badge>}
          </div>
          <h1 className="mt-3 text-[40px] sm:text-[48px]">{display}</h1>
          <p className="mt-2 text-[14.5px] text-ink-soft">
            Opened {formatDate(c.createdAt, true)}
            {c.leadName ? ` · Circle Lead: ${c.leadName}` : " · No Circle Lead yet"}
          </p>
        </div>
        <div className="flex gap-2">
          {!c.leadUid && (
            <button className="btn-primary" onClick={() => takeCase(c.id, profile)}>
              Take this case
            </button>
          )}
          {c.leadUid && c.status !== "resolved" && (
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

      {c.urgent && (
        <div className="mt-5">
          <CrisisPanel compact />
        </div>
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
                    Tasks for the attendance office, tutor and hostel need the student&rsquo;s roll number. Invite them to share it in the conversation when it&rsquo;s right.
                  </p>
                </div>
              )}
            </section>

            <section className="panel p-7">
              <h2 className="text-[16px] font-semibold">Their circle</h2>
              <p className="text-[13px] text-ink-faint">Set by the student. You can only send tasks inside it.</p>
              <div className="mt-2 flex justify-center">
                <CircleViz consent={c.consent} size={240} centerLabel={c.alias.split(" ")[0]} leadLabel="You" />
              </div>
            </section>
          </div>
          <section className="panel p-7" aria-labelledby="mood">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="mood" className="text-[16px] font-semibold">
                Daily check-ins
              </h2>
              <span className="text-[12.5px] text-ink-faint">Shared with Circle Leads only, never departments</span>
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
            {tab === "actions" && <ActionsPanel c={c} actions={actions} by={profile.name ?? "Circle Lead"} canAct={mine} />}
            {tab === "chat" && (
              <Chat
                caseId={c.id}
                me="lead"
                myName={profile.name ?? "Circle Lead"}
                emptyHint={`Start gently. ${c.alias} only sees your name.`}
                disabled={!mine}
                disabledHint="Take this case to message the student."
                quickReplies={[
                  `Hi, I'm ${profile.name}, your Circle Lead. I've read everything you wrote, so you won't need to repeat it.`,
                  "How are you feeling today?",
                  "Would you be comfortable sharing your name and roll number? It lets me ask the attendance office or your tutor to help. Your story stays private.",
                  "I've sent a task to the team. You'll see it move in your tracker.",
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

function ActionsPanel({ c, actions, by, canAct }: { c: CaseDoc; actions: any[]; by: string; canAct: boolean }) {
  const [open, setOpen] = useState(false);
  const inCircle = CIRCLE.filter((m) => c.consent[m.id]);
  const sorted = [...actions].sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));

  return (
    <div>
      {!canAct ? (
        <p className="mb-4 bg-paper px-4 py-3 text-[13.5px] text-ink-soft">Take this case to send action cards.</p>
      ) : !open ? (
        <button className="btn-primary mb-4 w-full" onClick={() => setOpen(true)} disabled={inCircle.length === 0}>
          <Plus className="h-4 w-4" aria-hidden /> New action card
        </button>
      ) : (
        <NewAction c={c} by={by} onDone={() => setOpen(false)} />
      )}
      {canAct && inCircle.length === 0 && <p className="mb-4 text-[13px] text-ink-faint">The student hasn&rsquo;t added any team to their circle yet.</p>}

      {sorted.length === 0 ? (
        <p className="py-4 text-center text-[13.5px] text-ink-faint">No action cards yet.</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((a) => (
            <li key={a.id} className="bg-paper p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-ink-faint">{circleById(a.department)?.name}</p>
                  <p className="text-[14px] font-semibold">{a.title}</p>
                </div>
                {a.status === "done" ? <Badge tone="good">Done</Badge> : <Badge tone="neutral">Open</Badge>}
              </div>
              <p className="mt-1 text-[12.5px] text-ink-faint">
                {a.status === "done" ? `Done by ${a.doneBy ?? "department"} · ${formatDate(a.doneAt, true)}` : `Review by ${a.reviewDate}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NewAction({ c, by, onDone }: { c: CaseDoc; by: string; onDone: () => void }) {
  const inCircle = CIRCLE.filter((m) => c.consent[m.id]);
  const firstUsable = inCircle.find((m) => !m.needsIdentity || c.revealed) ?? inCircle[0];
  const [dept, setDept] = useState<DeptId>(firstUsable.id);
  const member = circleById(dept)!;
  const blocked = member.needsIdentity && !c.revealed;
  const [title, setTitle] = useState(member.templates[0]);
  const [note, setNote] = useState("");
  const twoWeeks = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const [review, setReview] = useState(twoWeeks);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createAction(c, { department: dept, title: title.trim(), note: note.trim(), reviewDate: formatDate(new Date(review)), by });
      onDone();
    } catch (err: any) {
      setError(err?.code === "permission-denied" ? "Blocked by the student's consent rules." : err?.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 space-y-4 border border-ink p-5 animate-fade-in">
      <div>
        <label htmlFor="dept" className="label">
          Send to
        </label>
        <select
          id="dept"
          className="field"
          value={dept}
          onChange={(e) => {
            const d = e.target.value as DeptId;
            setDept(d);
            setTitle(circleById(d)!.templates[0]);
          }}
        >
          {inCircle.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.needsIdentity && !c.revealed ? " (needs identity)" : ""}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[12.5px] text-ink-soft">
          {member.access === "story" ? "This team can also read the story, because the student allowed it." : "This team will see the task only. Never the story."}
        </p>
      </div>
      {blocked ? (
        <p className="border-l-2 border-amber bg-amber-soft px-3 py-2 text-[13px] text-amber">
          {member.name} works with official records, so it needs the student&rsquo;s roll number. Ask {c.alias} to share their identity first.
        </p>
      ) : (
        <>
          <div>
            <label htmlFor="title" className="label">
              Task
            </label>
            <input id="title" required className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {member.templates.map((t) => (
                <button type="button" key={t} onClick={() => setTitle(t)} className="chip border border-line-strong bg-white py-1 text-ink-soft hover:border-ink hover:text-ink">
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="note" className="label">
              Note for the team (optional)
            </label>
            <textarea
              id="note"
              rows={2}
              className="field"
              placeholder="Practical details only. Don't include anything from the story."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="review" className="label">
              Review by
            </label>
            <input id="review" type="date" className="field" value={review} onChange={(e) => setReview(e.target.value)} />
          </div>
        </>
      )}
      <ErrorNote>{error}</ErrorNote>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy || blocked}>
          {busy ? "Sending…" : "Send action card"}
        </button>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function NextStep({ c, actions, mine }: { c: CaseDoc; actions: any[]; mine: boolean }) {
  const recordTeamsInCircle = CIRCLE.some((m) => m.needsIdentity && c.consent[m.id]);
  const done = actions.filter((a) => a.status === "done").length;
  let text: string;
  if (c.status === "resolved") text = "This case is resolved. The student can still message you, and you can reopen it at any time.";
  else if (!c.leadUid) text = "Press Take this case. The student's tracker will show your name straight away, so they know someone has it.";
  else if (!mine) text = `${c.leadName} owns this case. You can read it, but only they can message the student or send action cards.`;
  else if (actions.length === 0 && recordTeamsInCircle && !c.revealed)
    text = "Say hello in Conversation. Attendance, tutor and hostel tasks unlock once the student shares their identity; counselling and anti-ragging cards can be sent now.";
  else if (actions.length === 0) text = "Send action cards to the teams in the student's circle. Each team sees only its own task.";
  else if (done < actions.length) text = `Waiting on departments: ${done} of ${actions.length} tasks done. You can add more action cards any time.`;
  else text = "Every task is done. Check in with the student in Conversation, then mark the case resolved.";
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
