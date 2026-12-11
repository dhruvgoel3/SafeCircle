"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Clock, Eye, Fingerprint, MessagesSquare, Users } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import Chat from "@/components/Chat";
import Tracker from "@/components/Tracker";
import Resources from "@/components/Resources";
import { Badge, ErrorNote, Spinner, TagChip } from "@/components/ui";
import { markSeen, revealIdentity, updateConsent, useCaseActionsForStudent, useLiveDoc, useLogsForStudent, useMessages } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { CIRCLE, DeptId } from "@/lib/constants";
import { cx, formatDate, toDate } from "@/lib/helpers";
import type { CaseDoc, Consent } from "@/lib/types";

type Tab = "chat" | "circle" | "log" | "identity";

function duration(ms: number) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ${m % 60 ? `${m % 60} min` : ""}`.trim() : `${Math.floor(h / 24)} d ${h % 24} h`;
}

/** The 24-hour promise: every student knows when a human will reach them. */
function Promise24({ c }: { c: CaseDoc }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const created = toDate(c.createdAt)?.getTime() ?? now;
  const first = toDate(c.firstContactAt)?.getTime();
  if (first)
    return (
      <p className="flex items-center gap-2 text-[14px]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime">
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
        </span>
        A Circle Lead reached you in <strong className="font-semibold">{duration(first - created)}</strong>
      </p>
    );
  if (c.leadName)
    return (
      <p className="flex items-center gap-2 text-[14px]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime">
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
        </span>
        <strong className="font-semibold">{c.leadName}</strong> is looking after your case
      </p>
    );
  const left = created + 24 * 3600e3 - now;
  return (
    <p className="flex items-center gap-2 text-[14px]">
      <Clock className="h-4 w-4" aria-hidden />
      {left > 0 ? (
        <>
          A Circle Lead will reach you within <strong className="font-semibold">{duration(left)}</strong>
        </>
      ) : (
        <>Your case is at the top of the queue. A Circle Lead is being alerted now.</>
      )}
    </p>
  );
}

export default function StudentCase() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { item: c, loading } = useLiveDoc<CaseDoc>(["cases", id]);
  const { items: actions } = useCaseActionsForStudent(id, profile?.uid);
  const { items: logs } = useLogsForStudent(id, profile?.uid);
  const [tab, setTab] = useState<Tab>("chat");
  const [welcome, setWelcome] = useState(false);

  const { items: msgs } = useMessages(id);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("welcome")) setWelcome(true);
    const t = q.get("tab") as Tab | null;
    if (t && ["chat", "circle", "log", "identity"].includes(t)) setTab(t);
  }, []);

  useEffect(() => {
    if (tab === "chat") markSeen(id);
  }, [tab, id, msgs.length]);

  if (loading) return <Spinner />;
  if (!c) return <p className="text-ink-soft">This case doesn&rsquo;t exist or isn&rsquo;t yours.</p>;

  const tabs: { id: Tab; label: string; icon: any; count?: number }[] = [
    { id: "chat", label: "Conversation", icon: MessagesSquare },
    { id: "circle", label: "My circle", icon: Users },
    { id: "log", label: "Who viewed", icon: Eye, count: logs.length },
    { id: "identity", label: "Your identity", icon: Fingerprint },
  ];
  const done = actions.filter((a) => a.status === "done").length;

  return (
    <div>
      <Link href="/student/cases" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> My cases
      </Link>

      {welcome && (
        <div className="mt-6 bg-lime px-6 py-5 animate-fade-in" role="status">
          <p className="text-[18px] font-medium">Sent. You won&rsquo;t have to tell this again.</p>
          <p className="mt-1 text-[14.5px]">
            Your case code is <strong>{c.code}</strong>. Keep it if you want to mention your case to anyone. A Circle Lead will reach you within 24 hours.
          </p>
        </div>
      )}

      <header className="mt-8 grid gap-6 border-b border-line pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold tracking-airy text-ink-faint">{c.code}</span>
            {c.revealed ? <Badge tone="good">Name shared</Badge> : <Badge tone="sealed">Identity sealed</Badge>}
            {c.urgent && <Badge tone="urgent">Urgent</Badge>}
            {c.status === "resolved" && <Badge tone="good">Resolved</Badge>}
          </div>
          <h1 className="mt-3 max-w-[30ch] text-[32px] leading-tight sm:text-[40px]">{c.title}</h1>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {c.tags?.map((t) => (
              <TagChip key={t} id={t} active={false} />
            ))}
          </div>
        </div>
        <div className="space-y-2 lg:text-right">
          <Promise24 c={c} />
          {actions.length > 0 && (
            <p className="text-[14px] text-ink-soft lg:text-right">
              {done} of {actions.length} tasks done by your university
            </p>
          )}
        </div>
      </header>

      <div className="mt-10 grid items-start gap-10 animate-rise lg:grid-cols-[340px_minmax(0,1fr)]">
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
            {tab === "chat" && (
              <Chat
                caseId={c.id}
                me="student"
                myName={c.alias}
                emptyHint={c.leadName ? `Say hello to ${c.leadName}. They only know you as ${c.alias}.` : "Your Circle Lead will message you here. You can write first if you like."}
              />
            )}
            {tab === "circle" && <CircleEditor c={c} />}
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
            {tab === "identity" && <IdentityPanel c={c} />}
          </div>
        </section>
      </div>
    </div>
  );
}

function prettyRole(r: string) {
  return CIRCLE.find((m) => m.id === r)?.name ?? r;
}

function CircleEditor({ c }: { c: CaseDoc }) {
  const [consent, setConsent] = useState<Consent>(c.consent);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(consent) !== JSON.stringify(c.consent);

  const toggle = (id: DeptId) => {
    setSaved(false);
    setConsent((x) => ({ ...x, [id]: !x[id] }));
  };

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[320px_1fr]">
      <div className="flex justify-center bg-white p-4">
        <CircleViz consent={consent} onToggle={toggle} size={300} centerLabel="You" />
      </div>
      <div>
        <p className="text-[14.5px] text-ink-soft">Tap a team to add or remove it. Removing a team stops it seeing anything new from you.</p>
        <ul className="mt-4 divide-y divide-line border-y border-line text-[14.5px]">
          {CIRCLE.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-3">
              <span className={consent[m.id] ? "font-semibold" : "text-ink-faint"}>{m.name}</span>
              <span className="text-[13px] text-ink-faint">{consent[m.id] ? (m.access === "story" ? "Reads your story" : "Tasks only") : "Outside your circle"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex items-center gap-3">
          <button
            className="btn-primary"
            disabled={!dirty || busy}
            onClick={async () => {
              setBusy(true);
              await updateConsent(c.id, consent);
              setBusy(false);
              setSaved(true);
            }}
          >
            {busy ? "Saving…" : "Save my circle"}
          </button>
          {saved && !dirty && <span className="text-[13.5px] font-semibold">Circle updated</span>}
        </div>
      </div>
    </div>
  );
}

function IdentityPanel({ c }: { c: CaseDoc }) {
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [program, setProgram] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (c.revealed && c.identity)
    return (
      <div>
        <p className="text-[14.5px] text-ink-soft">You&rsquo;ve shared who you are. Your Circle Lead can now send tasks to teams that work with official records.</p>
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
      await revealIdentity(c.id, { name: name.trim(), roll: roll.trim(), program: program.trim() });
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
            Right now staff know you as <strong className="text-ink">{c.alias}</strong>. Some help, like pausing an attendance penalty, needs your roll number. Nothing changes
            until you press the button.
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
          <span>I understand my Circle Lead and the teams in my circle will see my name and roll number on this case.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="btn-primary" disabled={!agree || busy}>
          {busy ? "Sharing…" : "Share my identity on this case"}
        </button>
      </form>
      <aside className="bg-white p-5 text-[14px] text-ink-soft">
        <p className="font-semibold text-ink">Who sees what after you share</p>
        <ul className="mt-3 space-y-2.5">
          <li>Circle Lead: your name with your story</li>
          <li>Story readers in your circle: your name with your story</li>
          <li>Task-only teams: name and roll number on the task, nothing else</li>
          <li>Anyone outside your circle: nothing</li>
        </ul>
      </aside>
    </div>
  );
}
