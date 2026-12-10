"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, Fingerprint, MessagesSquare, Users } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import Chat from "@/components/Chat";
import Tracker from "@/components/Tracker";
import { Badge, ErrorNote, Spinner, TagChip } from "@/components/ui";
import { revealIdentity, updateConsent, useCaseActionsForStudent, useLiveDoc, useLogsForStudent } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { CIRCLE, DeptId } from "@/lib/constants";
import { cx, formatDate, toDate } from "@/lib/helpers";
import type { CaseDoc, Consent } from "@/lib/types";

type Tab = "chat" | "circle" | "log" | "identity";

export default function StudentCase() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { item: c, loading } = useLiveDoc<CaseDoc>(["cases", id]);
  const { items: actions } = useCaseActionsForStudent(id, profile?.uid);
  const { items: logs } = useLogsForStudent(id, profile?.uid);
  const [tab, setTab] = useState<Tab>("chat");
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("welcome")) setWelcome(true);
  }, []);

  if (loading) return <Spinner />;
  if (!c) return <p className="text-ink-soft">This case doesn&rsquo;t exist or isn&rsquo;t yours.</p>;

  const tabs: { id: Tab; label: string; icon: any; count?: number }[] = [
    { id: "chat", label: "Conversation", icon: MessagesSquare },
    { id: "circle", label: "My circle", icon: Users },
    { id: "log", label: "Who viewed", icon: Eye, count: logs.length },
    { id: "identity", label: "Your identity", icon: Fingerprint },
  ];

  return (
    <div>
      <Link href="/student" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Your cases
      </Link>

      {welcome && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-haven/30 bg-haven-soft p-4 animate-fade-in" role="status">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-haven" aria-hidden />
          <div>
            <p className="font-semibold text-haven-deep">Sent. You won&rsquo;t have to tell this again.</p>
            <p className="text-[14px] text-ink-soft">
              Your case code is <strong className="text-ink">{c.code}</strong>. A Circle Lead usually picks up within 24 hours, and you&rsquo;ll see every step below.
            </p>
          </div>
        </div>
      )}

      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-ink-faint">{c.code}</span>
            {c.revealed ? <Badge tone="good">Name shared</Badge> : <Badge tone="sealed">Identity sealed</Badge>}
            {c.urgent && <Badge tone="urgent">Urgent</Badge>}
            {c.status === "resolved" && <Badge tone="good">Resolved</Badge>}
          </div>
          <h1 className="mt-2 text-[26px] font-semibold leading-snug sm:text-[30px]">{c.title}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {c.tags?.map((t) => (
              <TagChip key={t} id={t} />
            ))}
          </div>
        </div>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <section className="panel p-5" aria-labelledby="where">
          <h2 id="where" className="mb-4 text-[17px] font-semibold">
            Where your help is
          </h2>
          <Tracker c={c} actions={actions} />
        </section>

        <section className="panel">
          <div className="flex overflow-x-auto border-b border-line px-2" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cx(
                  "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-[14px] font-semibold",
                  tab === t.id ? "border-haven text-ink" : "border-transparent text-ink-faint hover:text-ink-soft"
                )}
              >
                <t.icon className="h-4 w-4" aria-hidden />
                {t.label}
                {!!t.count && <span className="rounded-full bg-mist px-1.5 text-[11px]">{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="p-5">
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
                <p className="mb-4 text-[14px] text-ink-soft">Every time a staff member opens your case, reads your story or acts on a task, it shows up here.</p>
                {logs.length === 0 ? (
                  <p className="py-6 text-center text-[14px] text-ink-faint">Nobody has opened your case yet.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {[...logs]
                      .sort((a, b) => (toDate(b.at)?.getTime() ?? 0) - (toDate(a.at)?.getTime() ?? 0))
                      .map((l) => (
                        <li key={l.id} className="flex items-start justify-between gap-4 py-3 text-[14px]">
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
    <div className="grid items-start gap-6 xl:grid-cols-[320px_1fr]">
      <div className="flex justify-center">
        <CircleViz consent={consent} onToggle={toggle} size={320} centerLabel="You" />
      </div>
      <div>
        <p className="text-[14px] text-ink-soft">Tap a circle to add or remove that team. Removing someone stops them seeing anything new from you.</p>
        <ul className="mt-4 space-y-1.5 text-[14px]">
          {CIRCLE.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 rounded border border-line px-3 py-2">
              <span className={consent[m.id] ? "font-semibold" : "text-ink-faint"}>{m.name}</span>
              <span className="text-[12.5px] text-ink-faint">{consent[m.id] ? (m.access === "story" ? "Reads your story" : "Tasks only") : "Outside your circle"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center gap-3">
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
          {saved && !dirty && <span className="text-[13px] font-semibold text-haven">Circle updated</span>}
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
        <p className="text-[14px] text-ink-soft">You&rsquo;ve shared who you are. Your Circle Lead can now send tasks to teams that work with official records.</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["Name", c.identity.name],
            ["Roll number", c.identity.roll],
            ["Programme", c.identity.program],
          ].map(([k, v]) => (
            <div key={k} className="rounded border border-line p-3">
              <dt className="text-[12px] font-semibold text-ink-faint">{k}</dt>
              <dd className="mt-0.5 font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[13px] text-ink-faint">Departments that only get tasks see your name and roll number on the task, never your story.</p>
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
    <div className="grid gap-6 xl:grid-cols-[1fr_260px]">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h3 className="text-[18px] font-semibold">Share who you are, when you&rsquo;re ready</h3>
          <p className="mt-1 text-[14px] text-ink-soft">
            Right now staff know you as <strong className="text-ink">{c.alias}</strong>. Some help, like pausing an attendance penalty, needs your roll number. Nothing
            changes until you press the button.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="n" className="label">
              Full name
            </label>
            <input id="n" required className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="r" className="label">
              Roll number
            </label>
            <input id="r" required className="field" value={roll} onChange={(e) => setRoll(e.target.value)} />
          </div>
          <div>
            <label htmlFor="p" className="label">
              Programme and year
            </label>
            <input id="p" required className="field" placeholder="B.Tech CSE, 3rd year" value={program} onChange={(e) => setProgram(e.target.value)} />
          </div>
        </div>
        <label className="flex items-start gap-2.5 text-[14px]">
          <input type="checkbox" className="mt-1 accent-haven" checked={agree} onChange={(e) => setAgree(e.target.checked)} aria-label="I agree to share my name and roll number on this case" />
          <span>I understand my Circle Lead and the teams in my circle will see my name and roll number on this case.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="btn-primary" disabled={!agree || busy}>
          {busy ? "Sharing…" : "Share my identity on this case"}
        </button>
      </form>
      <aside className="rounded-lg bg-mist p-4 text-[13.5px] text-ink-soft">
        <p className="font-semibold text-ink">Who sees what after you share</p>
        <ul className="mt-2 space-y-1.5">
          <li>Circle Lead: your name with your story</li>
          <li>Story readers in your circle: your name with your story</li>
          <li>Task-only teams: your name and roll number on the task, nothing else</li>
          <li>Anyone outside your circle: nothing</li>
        </ul>
      </aside>
    </div>
  );
}
