"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Eye, Fingerprint, MessagesSquare, PenLine, Sparkles, UserRound } from "lucide-react";
import PlanReview, { Analysing, useEnsurePlan } from "@/components/PlanReview";
import Chat from "@/components/Chat";
import Tracker from "@/components/Tracker";
import StudentTaskInbox from "@/components/StudentTaskInbox";
import Resources from "@/components/Resources";
import { Badge, ErrorNote, Spinner, TagChip } from "@/components/ui";
import {
  addToStory,
  confirmAddition,
  markSeen,
  requestHuman,
  revealIdentity,
  unlockIdentityTasks,
  useCaseActionsForStudent,
  useLiveDoc,
  useLogsForStudent,
  useMessages,
} from "@/lib/data";
import { catalogByKind, Plan } from "@/lib/plan";
import { useAuth } from "@/lib/auth";
import { CIRCLE, circleById } from "@/lib/constants";
import { cx, formatDate, toDate } from "@/lib/helpers";
import type { ActionDoc, CaseDoc } from "@/lib/types";

type Tab = "add" | "chat" | "log" | "identity";

export default function StudentCase() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { item: c, loading } = useLiveDoc<CaseDoc>(["cases", id]);
  const { items: actions } = useCaseActionsForStudent(id, profile?.uid);
  const { items: logs } = useLogsForStudent(id, profile?.uid);
  const [tab, setTab] = useState<Tab>("add");
  const { items: msgs } = useMessages(id);
  const planError = useEnsurePlan(c);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (t && ["add", "chat", "log", "identity"].includes(t)) setTab(t);
  }, []);

  useEffect(() => {
    if (tab === "chat") markSeen(id);
  }, [tab, id, msgs.length]);

  if (loading) return <Spinner />;
  if (!c || !profile) return <p className="text-ink-soft">This case doesn&rsquo;t exist or isn&rsquo;t yours.</p>;

  if (c.planStatus === "analysing" || (c.planStatus === "review" && !c.plan)) {
    return planError ? (
      <div className="mx-auto max-w-xl py-16">
        <ErrorNote>{planError}</ErrorNote>
        <button className="btn-primary mt-6" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    ) : (
      <Analysing />
    );
  }
  if (c.planStatus === "review") return <div className="mx-auto max-w-4xl"><PlanReview c={c} profile={profile} /></div>;

  const live = actions.filter((a) => a.status !== "cancelled" && a.status !== "suggested");
  const asks = actions.filter((a) => (a.waitingOnStudent && a.status !== "done") || a.status === "suggested").length;
  const done = live.filter((a) => a.status === "done").length;
  const inProgress = live.filter((a) => a.status === "open").length;
  const waitingOnYou = live.filter((a) => a.status === "blocked" && a.blockedReason === "identity").length;
  const teams = new Set(live.filter((a) => a.status === "open").map((a) => a.department)).size;
  const leadMsgs = msgs.filter((m) => m.from === "lead").length;

  const tabs: { id: Tab; label: string; icon: any; count?: number }[] = [
    { id: "add", label: "Add what I missed", icon: PenLine },
    { id: "chat", label: "Talk to a person", icon: MessagesSquare, count: leadMsgs },
    { id: "log", label: "Who viewed", icon: Eye, count: logs.length },
    { id: "identity", label: "Your identity", icon: Fingerprint },
  ];

  return (
    <div>
      <Link href="/student/cases" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> My cases
      </Link>

      <header className="mt-8 border-b border-line pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold tracking-airy text-ink-faint">{c.code}</span>
          {c.revealed ? <Badge tone="good">Name shared</Badge> : <Badge tone="sealed">Identity sealed</Badge>}
          {(c.risk === "high" || c.urgent) && <Badge tone="urgent">Priority</Badge>}
          {c.status === "resolved" && <Badge tone="good">Resolved</Badge>}
        </div>
        <h1 className="mt-3 max-w-[30ch] text-[32px] leading-tight sm:text-[40px]">{c.title}</h1>
        <div className="mt-6 grid gap-px bg-line sm:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="bg-paper p-5">
            <p className="flex items-center gap-2 text-[12.5px] font-semibold tracking-airy text-ink-faint">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> SafeCircle AI&rsquo;s plan
            </p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed">{c.summary ?? "Your case is being handled."}</p>
          </div>
          <MiniStat label="In progress now" value={inProgress} hint={teams ? `${teams} team${teams > 1 ? "s" : ""} in parallel` : undefined} />
          <MiniStat label="Done" value={`${done}/${live.length}`} />
          <MiniStat
            label="Waiting on you"
            value={waitingOnYou + asks}
            hint={asks ? "Your teams asked you something" : waitingOnYou ? "Share your roll number" : "Nothing"}
            strong={waitingOnYou + asks > 0}
          />
        </div>
        {waitingOnYou > 0 && (
          <button onClick={() => setTab("identity")} className="mt-4 inline-flex items-center gap-2 bg-lime px-4 py-2.5 text-[14px] font-semibold">
            <Fingerprint className="h-4 w-4" aria-hidden /> {waitingOnYou} task{waitingOnYou > 1 ? "s start" : " starts"} when you share your roll number
          </button>
        )}
      </header>

      <StudentTaskInbox c={c} actions={actions} />

      <div className="mt-10 grid items-start gap-10 animate-rise lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="space-y-10 lg:sticky lg:top-12">
          <section aria-labelledby="where">
            <h2 id="where" className="mb-5 text-[20px] font-medium">
              Where your help is
            </h2>
            <Tracker c={c} actions={actions} />
          </section>
          {c.status !== "resolved" && <Resources tags={c.tags} limit={3} />}
        </div>

        <section className="panel">
          <div className="flex overflow-x-auto border-b border-line px-3" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cx(
                  "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-4 text-[14.5px] font-medium tracking-airy",
                  tab === t.id ? "border-ink text-ink" : "border-transparent text-ink-faint hover:text-ink-soft"
                )}
              >
                <t.icon className="h-4 w-4" aria-hidden />
                {t.label}
                {!!t.count && <span className="rounded-sm bg-lime px-1.5 text-[11px] font-semibold text-ink">{t.count}</span>}
              </button>
            ))}
          </div>
          <div key={tab} className="p-6 animate-fade-in sm:p-7">
            {tab === "add" && <AddMore c={c} actions={actions} />}
            {tab === "chat" && <PersonPanel c={c} />}
            {tab === "log" && (
              <div>
                <p className="mb-5 text-[14.5px] text-ink-soft">Every time a staff member opens your case, reads your story or acts on a task, it shows up here. Nothing happens behind your back.</p>
                {logs.length === 0 ? (
                  <p className="py-8 text-center text-[14px] text-ink-faint">Nobody has opened your case yet.</p>
                ) : (
                  <ul className="divide-y divide-line border-y border-line">
                    {[...logs]
                      .sort((a, b) => (toDate(b.at)?.getTime() ?? 0) - (toDate(a.at)?.getTime() ?? 0))
                      .map((l) => (
                        <li key={l.id} className="flex items-start justify-between gap-4 py-3.5 text-[14.5px]">
                          <span>
                            <span className="font-semibold">{l.actorName}</span> <span className="text-ink-faint">({prettyRole(l.actorRole)})</span> {l.what}
                          </span>
                          <span className="shrink-0 text-[12.5px] text-ink-faint">{formatDate(l.at, true)}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            )}
            {tab === "identity" && <IdentityPanel c={c} actions={actions} />}
          </div>
        </section>
      </div>
    </div>
  );
}

function MiniStat({ label, value, hint, strong }: { label: string; value: number | string; hint?: string; strong?: boolean }) {
  return (
    <div className={cx("p-5", strong ? "bg-lime" : "bg-paper")}>
      <p className="text-[12.5px] font-semibold tracking-airy text-ink-faint">{label}</p>
      <p className="mt-1 text-[30px] font-light leading-none">{value}</p>
      {hint && <p className="mt-1.5 text-[12.5px] text-ink-soft">{hint}</p>}
    </div>
  );
}

/** "Add what I missed": the AI adds only what's new to the same case and the same teams. */
function AddMore({ c, actions }: { c: CaseDoc; actions: ActionDoc[] }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"write" | "thinking" | "review">("write");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  async function analyse() {
    setError("");
    setSent("");
    setPhase("thinking");
    try {
      setPlan(await addToStory(c, text.trim(), actions));
      setPhase("review");
    } catch (e: any) {
      setError(e?.message ?? "Couldn't update your case. Try again.");
      setPhase("write");
    }
  }

  async function confirm() {
    if (!plan) return;
    setPhase("thinking");
    try {
      const n = await confirmAddition(c, plan, actions);
      setSent(n ? `Done. ${n} new task${n > 1 ? "s were" : " was"} added to your case.` : "Saved to your story. Your existing teams already cover it.");
      setText("");
      setPlan(null);
      setPhase("write");
    } catch (e: any) {
      setError(e?.message ?? "Couldn't update your case. Try again.");
      setPhase("review");
    }
  }

  const updates = [...(c.updates ?? [])].sort((a, b) => (toDate(b.at)?.getTime() ?? 0) - (toDate(a.at)?.getTime() ?? 0));

  return (
    <div className="space-y-8">
      {phase !== "review" && (
        <div>
          <h3 className="text-[22px] font-light">Something new, or something you forgot?</h3>
          <p className="mt-2 text-[14.5px] text-ink-soft">Add it here. It joins your original story, and SafeCircle AI updates only the part of your plan that changes. Same case, same teams.</p>
          <label htmlFor="more" className="sr-only">
            What you want to add
          </label>
          <textarea
            id="more"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={phase === "thinking"}
            className="field mt-4 bg-white p-4 text-[16px]"
            placeholder="For example: I also have an attendance shortage notice now…"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[13.5px] font-semibold" role="status">
              {sent}
            </span>
            <button className="btn-primary" disabled={text.trim().length < 5 || phase === "thinking"} onClick={analyse}>
              {phase === "thinking" ? "Updating your plan…" : "Add to my case"}
            </button>
          </div>
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      {phase === "review" && plan && (
        <div className="animate-fade-in">
          <p className="flex items-center gap-2 text-[13px] font-semibold tracking-airy text-ink-soft">
            <Sparkles className="h-4 w-4" aria-hidden /> What changes
          </p>
          <p className="mt-2 text-[16px] leading-relaxed">{plan.summary}</p>
          {plan.departments.length === 0 ? (
            <p className="mt-4 bg-paper p-5 text-[14.5px] text-ink-soft">No new tasks needed. Your addition is saved to your story, so teams that can read it will see it.</p>
          ) : (
            <ul className="mt-5 space-y-px bg-line">
              {plan.departments.map((d) => (
                <li key={d.dept} className="bg-white p-5">
                  <p className="text-[16px] font-semibold">{circleById(d.dept)?.name}</p>
                  <p className="mt-1 text-[14px] text-ink-soft">{d.reason}</p>
                  <ul className="mt-2 text-[14px]">
                    {d.tasks.map((t) => (
                      <li key={t.kind}>New task: {catalogByKind(t.kind)?.title}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          {plan.risk === "high" && c.risk !== "high" && (
            <p className="mt-4 bg-forest p-4 text-[14px] text-white">This sounds urgent. A human wellbeing lead will be alerted as soon as you confirm.</p>
          )}
          <div className="mt-5 flex justify-end gap-3">
            <button className="btn-ghost" onClick={() => setPhase("write")}>
              Not now
            </button>
            <button className="btn-primary" onClick={confirm}>
              {plan.departments.length ? "Send the update" : "Done"}
            </button>
          </div>
        </div>
      )}

      {updates.length > 0 && (
        <div>
          <h3 className="text-[15px] font-semibold">History of this case</h3>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {updates.map((u, i) => (
              <li key={i} className="flex items-start justify-between gap-4 py-3 text-[14px]">
                <span>{u.text}</span>
                <span className="shrink-0 text-[12.5px] text-ink-faint">{formatDate(u.at, true)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PersonPanel({ c }: { c: CaseDoc }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-6">
      {!c.leadName && (
        <div className="flex flex-col gap-4 bg-paper p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 text-[14.5px]">
            <UserRound className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <span>
              {c.wantsHuman || c.risk === "high" ? (
                <>
                  <span className="font-semibold">A wellbeing lead has been alerted.</span> They&rsquo;ll reply here. You can write first.
                </>
              ) : (
                <>
                  <span className="font-semibold">SafeCircle AI is coordinating your teams.</span> Want to talk to a real person? A trained wellbeing lead will join your case.
                </>
              )}
            </span>
          </p>
          {!c.wantsHuman && c.risk !== "high" && (
            <button
              className="btn-primary shrink-0"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await requestHuman(c.id);
                setBusy(false);
              }}
            >
              Ask for a person
            </button>
          )}
        </div>
      )}
      <Chat
        caseId={c.id}
        me="student"
        myName={c.alias}
        emptyHint={c.leadName ? `Say hello to ${c.leadName}. They only know you as ${c.alias}.` : "Messages here go to the wellbeing lead, a real person."}
      />
    </div>
  );
}

function prettyRole(r: string) {
  return CIRCLE.find((m) => m.id === r)?.name ?? r;
}

function IdentityPanel({ c, actions }: { c: CaseDoc; actions: ActionDoc[] }) {
  const { profile } = useAuth();
  const [name, setName] = useState(profile?.name ?? "");
  const [roll, setRoll] = useState(profile?.roll ?? "");
  const [program, setProgram] = useState(profile?.program ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (c.revealed && c.identity)
    return (
      <div>
        <p className="text-[14.5px] text-ink-soft">You&rsquo;ve shared who you are. Tasks for teams that work with official records have started.</p>
        <dl className="mt-5 grid gap-px bg-line sm:grid-cols-3">
          {[
            ["Name", c.identity.name],
            ["Roll number", c.identity.roll],
            ["Programme", c.identity.program],
          ].map(([k, v]) => (
            <div key={k} className="bg-white p-4">
              <dt className="text-[12.5px] font-semibold tracking-airy text-ink-faint">{k}</dt>
              <dd className="mt-1 text-[16px] font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-[13.5px] text-ink-faint">Task-only teams see your name and roll number on the task, never your story.</p>
      </div>
    );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const identity = { name: name.trim(), roll: roll.trim(), program: program.trim() };
      await revealIdentity(c.id, identity);
      await unlockIdentityTasks({ ...c, revealed: true, identity }, identity, actions);
    } catch (err: any) {
      setError(err?.message ?? "Couldn't save. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_260px]">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <h3 className="text-[22px] font-light">Share who you are, when you&rsquo;re ready</h3>
          <p className="mt-2 text-[14.5px] text-ink-soft">
            Right now staff know you as <strong className="text-ink">{c.alias}</strong>. Some help, like pausing an attendance penalty, needs your roll number. Those tasks start the moment you share it. Nothing changes until you press the button.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="n" className="label">
              Full name
            </label>
            <input id="n" required className="field bg-white" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="r" className="label">
              Roll number
            </label>
            <input id="r" required className="field bg-white" value={roll} onChange={(e) => setRoll(e.target.value)} />
          </div>
          <div>
            <label htmlFor="p" className="label">
              Programme and year
            </label>
            <input id="p" required className="field bg-white" placeholder="B.Tech CSE, 3rd year" value={program} onChange={(e) => setProgram(e.target.value)} />
          </div>
        </div>
        <label className="flex items-start gap-3 text-[14.5px]">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-ink" checked={agree} onChange={(e) => setAgree(e.target.checked)} aria-label="I agree to share my name and roll number on this case" />
          <span>I understand the wellbeing lead and the teams on my plan will see my name and roll number on this case.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="btn-primary" disabled={!agree || busy}>
          {busy ? "Sharing…" : "Share my identity on this case"}
        </button>
      </form>
      <aside className="bg-white p-5 text-[14px] text-ink-soft">
        <p className="font-semibold text-ink">Who sees what after you share</p>
        <ul className="mt-3 space-y-2.5">
          <li>Wellbeing lead: your name with your story</li>
          <li>Story readers on your plan: your name with your story</li>
          <li>Task-only teams: name and roll number on the task, nothing else</li>
          <li>Anyone not on your plan: nothing</li>
        </ul>
      </aside>
    </div>
  );
}
