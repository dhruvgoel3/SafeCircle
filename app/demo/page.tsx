"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, ListChecks, Loader2, Minus } from "lucide-react";
import { Logo, ErrorNote, friendlyAuthError } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_MODE, DemoAccount, DemoKey, enterAs } from "@/lib/demo";
import { cx } from "@/lib/helpers";

const STEPS: { who: DemoKey; title: string; doThis: string; solves: string; go: string }[] = [
  {
    who: "student",
    title: "Tell the story once and choose the circle",
    doThis:
      "Write what's happening (try the ragging story). SafeCircle tags it and suggests who can help. Keep counselling and attendance in your circle, then send.",
    solves: "The student no longer repeats a painful story to each of the 12 departments.",
    go: "/student/new",
  },
  {
    who: "lead",
    title: "Pick up the case",
    doThis: "The new case is at the top of the list. Open it, press Take this case, and say hello in Conversation.",
    solves: "One named person owns the case within hours, instead of three weeks of silence.",
    go: "/lead",
  },
  {
    who: "student",
    title: "Reply and share identity when ready",
    doThis: "Open your case. Read the Circle Lead's message, then go to Your identity and share your name and roll number.",
    solves: "Students can start anonymously, so fear of being identified no longer stops them asking.",
    go: "/student",
  },
  {
    who: "lead",
    title: "Send action cards to departments",
    doThis: "Open the case, press New action card. Send “Hold attendance penalty” to the Attendance office and “Book a first counselling session” to Counselling.",
    solves: "Departments act together on one case. A team outside the student's circle can't even be selected.",
    go: "/lead",
  },
  {
    who: "attendance",
    title: "Act on the task, without the story",
    doThis: "You see the roll number and the task only. Press Mark done.",
    solves: "The student isn't punished for attendance, and their private story never reaches this office.",
    go: "/dept",
  },
  {
    who: "counselling",
    title: "Read the shared story",
    doThis: "Press Read the story shared with your team, then Mark done. This works only because the student allowed it.",
    solves: "The first counselling session starts with context, and the student never re-explains.",
    go: "/dept",
  },
  {
    who: "student",
    title: "See every step and every view",
    doThis: "Open your case: the tracker has turned green. Open Who viewed to see every staff member who opened your case.",
    solves: "Students can trust the system because nothing happens behind their back.",
    go: "/student",
  },
];

export default function Demo() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function go(key: DemoKey, path?: string, id?: string) {
    setError("");
    setBusy(id ?? key);
    try {
      const home = await enterAs(key);
      router.push(path ?? home);
    } catch (e: any) {
      setError(e?.code ? friendlyAuthError(e) : e?.message ?? "Couldn't switch role.");
      setBusy(null);
    }
  }

  const student = DEMO_ACCOUNTS.find((a) => a.key === "student")!;
  const lead = DEMO_ACCOUNTS.find((a) => a.key === "lead")!;
  const taskOnly = DEMO_ACCOUNTS.filter((a) => a.role === "dept" && ["attendance", "academics", "hostel"].includes(a.key));
  const readers = DEMO_ACCOUNTS.filter((a) => a.role === "dept" && ["counselling", "anti_ragging"].includes(a.key));

  if (!DEMO_MODE)
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-[30px] font-semibold">Demo mode is off</h1>
        <p className="mt-2 text-ink-soft">This deployment uses real accounts only. Students can start at the home page; staff sign in from the staff page.</p>
        <Link href="/" className="btn-primary mt-6">
          Go to home
        </Link>
      </div>
    );

  return (
    <div className="min-h-screen pb-24">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link href="/" className="text-[14px] font-semibold text-ink-soft hover:text-ink">
          Back to home
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="pt-4">
          <h1 className="max-w-[20ch] text-[40px] font-semibold leading-[1.05] sm:text-[52px]">See SafeCircle from every side</h1>
          <p className="mt-4 max-w-[62ch] text-[16px] leading-relaxed text-ink-soft">
            SafeCircle has three kinds of users. Pick one to step into it: you&rsquo;re signed in instantly with a demo account. Switch roles any time with the{" "}
            <span className="font-semibold text-ink">Demo</span> button at the bottom of every screen.
          </p>
          {error && (
            <div className="mt-4 max-w-xl">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
        </section>

        {/* The problem, in one glance */}
        <section className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3" aria-label="Problem and solution">
          {[
            ["Help is split across 12 departments", "One case and one Circle Lead coordinate all of them."],
            ["Students repeat the story to every office", "They tell it once. Story-reader teams see it only with permission."],
            ["A 3-week wait with nobody in charge", "A named Circle Lead within hours, and quick fixes like an attendance hold the same day."],
          ].map(([p, s]) => (
            <div key={p} className="bg-paper p-5">
              <p className="text-[13px] font-semibold text-alarm">Today</p>
              <p className="mt-1 font-semibold">{p}</p>
              <p className="mt-3 text-[13px] font-semibold text-haven">With SafeCircle</p>
              <p className="mt-1 text-[14px] text-ink-soft">{s}</p>
            </div>
          ))}
        </section>

        {/* Roles */}
        <section className="mt-14">
          <h2 className="text-[28px] font-semibold">Choose a role</h2>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <RoleCard a={student} accent="ink" busy={busy === "student"} onEnter={() => go("student")} />
            <RoleCard a={lead} accent="staff" busy={busy === "lead"} onEnter={() => go("lead")} />
          </div>

          <h3 className="mt-10 flex items-center gap-2 text-[19px] font-semibold">
            <ListChecks className="h-5 w-5 text-ink-soft" aria-hidden /> Task-only departments
          </h3>
          <p className="mt-1 text-[14px] text-ink-soft">They receive a clear instruction and press Done. They never see why.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {taskOnly.map((a) => (
              <MiniRole key={a.key} a={a} busy={busy === a.key} onEnter={() => go(a.key)} />
            ))}
          </div>

          <h3 className="mt-8 flex items-center gap-2 text-[19px] font-semibold">
            <BookOpen className="h-5 w-5 text-amber" aria-hidden /> Story-reader departments
          </h3>
          <p className="mt-1 text-[14px] text-ink-soft">They can open the story, but only when the student has placed them in the circle. Every view is logged.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {readers.map((a) => (
              <MiniRole key={a.key} a={a} busy={busy === a.key} onEnter={() => go(a.key)} />
            ))}
          </div>
        </section>

        {/* Guided story */}
        <section className="mt-16">
          <h2 className="text-[28px] font-semibold">Walk through one case, start to finish</h2>
          <p className="mt-2 max-w-[62ch] text-ink-soft">
            Follow these seven steps in order. Each button switches you to the right role and opens the right screen. The whole journey takes about three minutes.
          </p>
          <ol className="mt-8 space-y-3">
            {STEPS.map((s, i) => {
              const a = DEMO_ACCOUNTS.find((x) => x.key === s.who)!;
              const id = `step-${i}`;
              return (
                <li key={id} className="panel grid gap-4 p-5 md:grid-cols-[44px_1fr_220px] md:items-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink font-display text-[16px] font-semibold text-white">{i + 1}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <RoleChip a={a} />
                      <h3 className="text-[17px] font-semibold">{s.title}</h3>
                    </div>
                    <p className="mt-1.5 text-[14px] text-ink">{s.doThis}</p>
                    <p className="mt-1.5 text-[13.5px] text-haven-deep">
                      <span className="font-semibold">Solves: </span>
                      {s.solves}
                    </p>
                  </div>
                  <button className="btn-quiet w-full" onClick={() => go(s.who, s.go, id)} disabled={!!busy}>
                    {busy === id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                    Open as {a.title}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </main>
    </div>
  );
}

function RoleChip({ a }: { a: DemoAccount }) {
  const cls = a.role === "student" ? "bg-ink text-white" : a.role === "lead" ? "bg-slateblue text-white" : "bg-haven-soft text-haven-deep";
  return <span className={cx("chip", cls)}>{a.title}</span>;
}

function RoleCard({ a, accent, busy, onEnter }: { a: DemoAccount; accent: "ink" | "staff"; busy: boolean; onEnter: () => void }) {
  return (
    <article className="panel flex flex-col p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[24px] font-semibold">{a.title}</h3>
          <p className="text-[13.5px] text-ink-faint">You become {a.person}</p>
        </div>
        <span className={cx("h-3 w-3 shrink-0 rounded-full", accent === "ink" ? "bg-ink" : "bg-slateblue")} aria-hidden />
      </div>
      <p className="mt-3 text-[15px]">{a.summary}</p>
      <div className="mt-5 grid flex-1 gap-5 sm:grid-cols-2">
        <List title="Sees" items={a.sees} />
        <List title="Does" items={a.does} />
      </div>
      <p className="mt-5 flex items-start gap-2 rounded bg-mist px-3 py-2 text-[13.5px] text-ink-soft">
        <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {a.never}
      </p>
      <button className="btn-primary mt-5 w-full py-3" onClick={onEnter} disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Enter as {a.title}
      </button>
    </article>
  );
}

function MiniRole({ a, busy, onEnter }: { a: DemoAccount; busy: boolean; onEnter: () => void }) {
  return (
    <article className="panel flex flex-col p-5">
      <h4 className="text-[17px] font-semibold">{a.title}</h4>
      <p className="text-[13px] text-ink-faint">{a.person}</p>
      <p className="mt-2 flex-1 text-[14px] text-ink-soft">{a.summary}</p>
      <p className="mt-3 text-[13px] font-semibold text-ink">{a.never}</p>
      <button className="btn-quiet mt-4 w-full" onClick={onEnter} disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Enter as {a.title}
      </button>
    </article>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-[13px] font-semibold text-ink-soft">{title}</p>
      <ul className="mt-1.5 space-y-1.5 text-[14px]">
        {items.map((x) => (
          <li key={x} className="flex items-start gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-haven" aria-hidden /> {x}
          </li>
        ))}
      </ul>
    </div>
  );
}
