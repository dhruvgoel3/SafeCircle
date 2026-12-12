"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Minus } from "lucide-react";
import { Avatar, ErrorNote, Logo, friendlyAuthError } from "@/components/ui";
import { Reveal } from "@/components/Motion";
import { DEMO_ACCOUNTS, DEMO_MODE, DemoKey, enterAs } from "@/lib/demo";
import { cx } from "@/lib/helpers";

const INNOVATIONS = [
  ["Tell it once, AI does the routing", "SafeCircle AI (Gemini) reads the story and splits it into tasks for the right departments, with a plain reason for each. No student has to work out which of 12 offices to visit."],
  ["You check the plan", "Before anything is sent, the student sees every team, why it was chosen and how each task will start, and can remove any team. A warning appears if they drop one that matters."],
  ["Parallel, with smart dependencies", "Independent tasks start at once. Only meaningful ones wait: the anti-ragging inquiry waits for the room change; absences are condoned on the counsellor's note. Done unlocks the next task automatically."],
  ["Human in the loop", "No coordinator bottleneck. The wellbeing lead only sees cases that need a person: high risk, a department flag, an overdue task, or the student asking."],
  ["Add what I missed", "New details go into the same case. The AI updates only the part of the plan that changes. One new case a day keeps queues fair; additions and emergency help are never limited."],
  ["Anonymous or verified", "Start with nothing, or with email and roll number. Record teams (academic affairs, exams, hostel, accounts, placement) wait for the roll number; everything else starts anyway."],
  ["Departments that talk", "Each task is a workspace: accept it, post progress, ask the student a question, suggest another team, close it with a note the student reads. No email chains, no repeating."],
  ["Tasks, not secrets", "Record teams get a task, never the story. Every view is logged in the student's “Who viewed”. All of it is enforced by database rules, not just hidden on screen."],
];

const STEPS: { who: DemoKey; title: string; happens: string; innovation: string; solves: string; go: string }[] = [
  {
    who: "student",
    title: "Dhruv starts the way he's comfortable",
    happens: "He picks “Stay fully anonymous”. No email, no roll number. Staff will only ever see “Calm River”.",
    innovation: "Anonymous or verified",
    solves: "Fear of being identified no longer stops students asking for help.",
    go: "/student",
  },
  {
    who: "student",
    title: "He tells his story once",
    happens: "Ragging by seniors in his hostel, skipped classes, an attendance warning. He presses Plan my support and watches SafeCircle AI read it.",
    innovation: "Tell it once, AI does the routing",
    solves: "No more repeating a painful story, or guessing which of 12 departments to visit.",
    go: "/student/new",
  },
  {
    who: "student",
    title: "He checks the AI's plan",
    happens: "Counselling, anti-ragging, hostel and attendance, each with a reason. The inquiry starts after his room change; attendance waits for his roll number. He keeps every team.",
    innovation: "You check the plan",
    solves: "AI does the work, but the student decides who knows what.",
    go: "/student",
  },
  {
    who: "counselling",
    title: "Counselling starts within minutes",
    happens: "Dr. Meera Iyer gets the task at the same moment as everyone else and reads the story Dhruv allowed, so the first session starts where he is. The view is logged for him.",
    innovation: "Parallel, with smart dependencies",
    solves: "From a 3-week queue to help starting the same day, while other teams work in parallel.",
    go: "/dept",
  },
  {
    who: "hostel",
    title: "Hostel affairs moves him, and the inquiry unlocks",
    happens: "Mr. Harish Singh arranges a room change and presses Mark done. The anti-ragging inquiry that was waiting on it starts by itself.",
    innovation: "Parallel, with smart dependencies",
    solves: "Cases never sit idle between teams waiting for someone to pass them on.",
    go: "/dept",
  },
  {
    who: "student",
    title: "He adds what he missed",
    happens: "“I also missed two internals.” SafeCircle AI adds one new task for the Examination and Records Cell to the same case. The other tasks don't change.",
    innovation: "Add what I missed",
    solves: "One living case instead of a new ticket every time something changes.",
    go: "/student",
  },
  {
    who: "attendance",
    title: "He shares his roll number; attendance acts",
    happens: "Feeling safer, Dhruv shares his roll number on this case. The waiting Academic Affairs task opens. Mr. Suresh Kumar sees only the roll number and the task, and presses Mark done.",
    innovation: "Tasks, not secrets",
    solves: "Dhruv isn't penalised for attendance, and his story never spreads.",
    go: "/dept",
  },
  {
    who: "lead",
    title: "A human steps in where it matters",
    happens: "Ms. Anjali Sharma's dashboard shows only cases needing a person: a high-risk story, a department's flag, an overdue task. She steps in, talks to the student and overrides the plan.",
    innovation: "Human in the loop",
    solves: "Scarce staff time goes to the students who need a person most.",
    go: "/lead",
  },
  {
    who: "student",
    title: "Dhruv sees every step",
    happens: "His tracker shows what's in progress, what's waiting and on what, and what's done. “Who viewed” lists everyone who opened his case.",
    innovation: "Tasks, not secrets",
    solves: "Trust: nothing happens behind his back.",
    go: "/student",
  },
];

const DEPT_JOURNEY: [string, string, string][] = [
  ["Task arrives", "The moment the student confirms their plan, the task lands in the team's New list with the student's alias (or name and roll number, if shared), a deadline and a practical note. Never the story, unless it's a story-reading team.", "Counselling sees “Book a first counselling session · due 14 Dec”"],
  ["Accept it", "One press. The student's tracker changes from “Sent, waiting to be picked up” to “Dr. Meera Iyer is on it”. The silence that makes students give up is gone.", "Accept task"],
  ["Work it, in the open", "Post short progress updates. The student and the wellbeing lead see them; no other team does.", "“Two rooms are free in Block D. Moving you tomorrow morning.”"],
  ["Ask the student, not the corridor", "Need a slot, a document or a preference? Ask on the task. The student answers on their case page, even fully anonymously. “Waiting for the student” shows on the task.", "“Tuesday 5:30 pm or Thursday 6 pm?”"],
  ["Bring in another team", "Spotted something outside your remit? Suggest a task for another team. The student approves it first, then it starts, with the usual dependency rules.", "Counselling → Tutor: “Give a 1-week extension”"],
  ["Close the loop", "Mark done with a note the student actually reads, from a ready-made template. Anything that was waiting on this task starts automatically.", "“You've been moved to room B-214 from tonight.”"],
  ["Stuck? A human steps in", "Flag the task, or miss the deadline, and it goes to the wellbeing lead's “Needs a human” queue with your note.", "“No free rooms this week, need the dean.”"],
];

const MATRIX: [string, string, string, string, string][] = [
  // what, student, wellbeing lead, story-reader dept, task-only dept
  ["The story", "Yes", "Yes", "Only if on the plan", "Never"],
  ["Name and roll number", "Yes", "After sharing", "After sharing", "After sharing, on the task"],
  ["Tasks", "All on their case", "All, and can override", "Their team's", "Their team's"],
  ["Daily check-ins", "Yes", "Yes", "Never", "Never"],
  ["Who viewed the case", "Yes", "Yes", "Never", "Never"],
];

export default function Journey() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [seedLog, setSeedLog] = useState<string[]>([]);
  const [seeding, setSeeding] = useState(false);

  async function go(key: DemoKey, path?: string, id?: string) {
    if (!DEMO_MODE) return;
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

  async function seed() {
    setSeeding(true);
    setSeedLog([]);
    try {
      const { seedDemoData } = await import("@/lib/seed");
      await seedDemoData((s) => setSeedLog((l) => [...l, s]));
    } catch (e: any) {
      setSeedLog((l) => [...l, `Stopped: ${e?.message ?? e}`]);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-page items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <Link href="/" className="btn-ghost">
              Home
            </Link>
            <Link href="/start" className="btn-primary">
              Get support
            </Link>
          </div>
        </div>
      </header>

      <section className="px-5 pb-16 pt-16 sm:px-8 sm:pt-24">
        <div className="mx-auto max-w-page">
          <p className="eyebrow animate-rise">The SafeCircle journey</p>
          <h1 className="mt-4 animate-rise [animation-delay:80ms] max-w-[17ch] text-[46px] sm:text-[64px] lg:text-[74px]">One story. Every team moves at once.</h1>
          <p className="mt-6 max-w-[60ch] text-[18px] leading-relaxed text-ink-soft">
            Follow Dhruv, a second-year being ragged in his hostel. He tells his story once; SafeCircle AI turns it into coordinated action across every department, and he
            stays in control of who knows what. A human steps in only where a person is needed.
          </p>
        </div>
      </section>

      {/* problem -> answer */}
      <section className="bg-paper px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-page rounded-3xl bg-forest px-8 py-12 text-white sm:px-14">
          <h2 className="display max-w-[26ch] text-[32px] text-white sm:text-[42px]">The brief&rsquo;s three numbers, and SafeCircle&rsquo;s answer to each.</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              ["40%", "rise in referrals", "AI handles the routing, so staff time goes to people, not paperwork. Students start anonymously and get help while they wait."],
              ["12", "fragmented departments", "One story becomes tasks for every team that can help, running in parallel, each seeing only what it must."],
              ["3 weeks", "to a first appointment", "Tasks start minutes after the story. Urgent cases go straight to a human, and overdue tasks escalate automatically."],
            ].map(([n, l, a]) => (
              <div key={n} className="border-t border-white/20 pt-5">
                <p className="text-[52px] font-light leading-none text-lime">{n}</p>
                <p className="mt-2 text-[15px] text-white/70">{l}</p>
                <p className="mt-5 text-[15.5px] leading-relaxed text-white">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* journey */}
      <section className="px-5 py-24 sm:px-8" aria-labelledby="journey-title">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">The user journey</p>
          <h2 id="journey-title" className="display mt-3 max-w-[22ch] text-[36px] sm:text-[48px]">
            Nine moments, one case, no waiting between teams.
          </h2>
          {error && (
            <div className="mt-6 max-w-xl">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
          <ol className="mt-12 border-t border-ink">
            {STEPS.map((s, i) => {
              const a = DEMO_ACCOUNTS.find((x) => x.key === s.who)!;
              const id = `step-${i}`;
              return (
                <Reveal as="li" key={id} className="grid gap-5 border-b border-line py-8 md:grid-cols-[72px_minmax(0,1fr)_minmax(0,1fr)_200px] md:gap-8">
                  <span className="text-[40px] font-light leading-none">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <span
                      className={cx(
                        "chip",
                        a.role === "student" ? "bg-ink text-white" : a.role === "lead" ? "bg-lime text-ink" : "border border-ink text-ink"
                      )}
                    >
                      {a.title}
                    </span>
                    <h3 className="mt-3 text-[22px] font-light leading-snug">{s.title}</h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{s.happens}</p>
                  </div>
                  <div className="bg-paper p-5">
                    <p className="text-[12.5px] font-semibold tracking-airy text-ink-faint">Innovation</p>
                    <p className="mt-1 text-[16px] font-semibold">{s.innovation}</p>
                    <p className="mt-3 text-[12.5px] font-semibold tracking-airy text-ink-faint">Solves</p>
                    <p className="mt-1 text-[14.5px]">{s.solves}</p>
                  </div>
                  <div className="md:pt-1">
                    {DEMO_MODE && (
                      <button className="btn-quiet w-full" onClick={() => go(s.who, s.go, id)} disabled={!!busy}>
                        {busy === id && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                        Open this screen
                      </button>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* department journey */}
      <section className="px-5 pb-24 sm:px-8" aria-labelledby="dept-journey">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">Inside a department</p>
          <h2 id="dept-journey" className="display mt-3 max-w-[24ch] text-[36px] sm:text-[48px]">
            How a team works a task, start to finish.
          </h2>
          <p className="mt-4 max-w-[62ch] text-[16px] text-ink-soft">
            Every task is a small shared workspace between one department, the student and the wellbeing lead. Teams coordinate through the case, not through email
            chains, and every step is visible to the student.
          </p>
          <ol className="stagger mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {DEPT_JOURNEY.map(([t, d, ex], i) => (
              <li key={t} className={cx("flex flex-col p-7", i === 1 ? "bg-lime" : "bg-paper")}>
                <span className="text-[13px] font-semibold text-ink-faint">{i + 1}</span>
                <h3 className="mt-5 text-[20px] font-medium">{t}</h3>
                <p className={cx("mt-2 flex-1 text-[14px] leading-relaxed", i === 1 ? "text-ink" : "text-ink-soft")}>{d}</p>
                <p className="mt-4 border-l-2 border-ink pl-3 text-[13px] font-medium">{ex}</p>
              </li>
            ))}
            <li className="flex flex-col justify-between bg-forest p-7 text-white">
              <p className="text-[15px] text-white/80">Try it: open the Medical and Health Center, accept a task, ask the student a question, then answer it as the student.</p>
              {DEMO_MODE && (
                <button className="btn-primary mt-6" onClick={() => go("counselling", "/dept", "dept-try")} disabled={!!busy}>
                  {busy === "dept-try" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  Open the Medical and Health Center
                </button>
              )}
            </li>
          </ol>
        </div>
      </section>

      {/* innovations */}
      <section className="bg-paper px-5 py-24 sm:px-8" aria-labelledby="innov">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">What&rsquo;s new here</p>
          <h2 id="innov" className="display mt-3 max-w-[24ch] text-[36px] sm:text-[48px]">
            AI-coordinated case management, with a human in the loop and the student in control.
          </h2>
          <ul className="stagger mt-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {INNOVATIONS.map(([t, d], i) => (
              <li key={t} className={cx("p-7 transition-colors", i === 1 ? "bg-lime" : "bg-white hover:bg-[#fafaf8]")}>
                <p className="text-[13px] font-semibold text-ink-faint">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-6 text-[21px] font-medium">{t}</h3>
                <p className={cx("mt-2 text-[14.5px] leading-relaxed", i === 1 ? "text-ink" : "text-ink-soft")}>{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* who sees what */}
      <section className="px-5 py-24 sm:px-8" aria-labelledby="matrix">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">Privacy by design</p>
          <h2 id="matrix" className="display mt-3 max-w-[22ch] text-[36px] sm:text-[48px]">
            Who sees what, enforced by the database.
          </h2>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-ink">
                  <th className="py-4 pr-4 font-semibold">What</th>
                  <th className="py-4 pr-4 font-semibold">Student</th>
                  <th className="py-4 pr-4 font-semibold">Wellbeing lead</th>
                  <th className="py-4 pr-4 font-semibold">Counselling, anti-ragging</th>
                  <th className="py-4 font-semibold">Record teams</th>
                </tr>
              </thead>
              <tbody>
                {MATRIX.map(([w, ...cells]) => (
                  <tr key={w} className="border-b border-line">
                    <th scope="row" className="py-4 pr-4 font-medium">
                      {w}
                    </th>
                    {cells.map((v, i) => (
                      <td key={i} className="py-4 pr-4">
                        <span className="inline-flex items-center gap-2">
                          {v === "Never" ? (
                            <Minus className="h-4 w-4 text-ink-faint" aria-hidden />
                          ) : (
                            <span className={cx("flex h-5 w-5 items-center justify-center rounded-full", v === "Yes" ? "bg-lime" : "border border-ink")}>
                              <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                            </span>
                          )}
                          <span className={v === "Never" ? "text-ink-faint" : ""}>{v}</span>
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* presentation access */}
      {DEMO_MODE && (
        <section className="bg-paper px-5 py-24 sm:px-8" aria-labelledby="try">
          <div className="mx-auto max-w-page">
            <p className="eyebrow">Presentation access</p>
            <h2 id="try" className="display mt-3 text-[36px] sm:text-[48px]">
              Step into any role.
            </h2>
            <p className="mt-3 max-w-[60ch] text-ink-soft">Every account follows the same security rules as a real user. The Viewing as button on every screen switches role in one click.</p>
            <p className="mt-4 max-w-[64ch] border-l-2 border-lime bg-white px-4 py-3 text-[14.5px]">
              <strong className="font-semibold">Presenting tip:</strong> each browser tab keeps its own sign-in. Open the student in one tab and a department in another, and
              watch the task appear the moment the student starts their plan.
            </p>
            <ul className="stagger mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
              {DEMO_ACCOUNTS.map((a) => (
                <li key={a.key}>
                  <button onClick={() => go(a.key)} disabled={!!busy} className="flex h-full w-full flex-col items-start bg-white p-6 text-left hover:bg-[#fafaf8] disabled:opacity-60">
                    <div className="flex w-full items-center justify-between">
                      <Avatar name={a.role === "student" ? "Dhruv" : a.person} tone={a.role === "lead" ? "lime" : "ink"} size={40} />
                      {busy === a.key && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    </div>
                    <p className="mt-5 text-[18px] font-medium">{a.title}</p>
                    <p className="text-[13px] text-ink-faint">{a.role === "student" ? "Dhruv (sample student)" : a.person}</p>
                    <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">{a.summary}</p>
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-12 grid gap-6 border-t border-line pt-10 md:grid-cols-[1fr_1fr]">
              <div>
                <h3 className="text-[20px] font-medium">Load a realistic week</h3>
                <p className="mt-2 max-w-[52ch] text-[14.5px] text-ink-soft">
                  Six students write their stories, SafeCircle AI turns them into tasks, departments act, flag and complete them, and the wellbeing lead steps into the cases that need a person. Everything goes through the normal
                  accounts and security rules. Safe to run twice: existing cases are skipped.
                </p>
                <button className="btn-dark mt-5" onClick={seed} disabled={seeding}>
                  {seeding && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {seeding ? "Loading…" : "Load sample data"}
                </button>
              </div>
              {seedLog.length > 0 && (
                <ol className="max-h-64 overflow-y-auto bg-white p-5 text-[13px] text-ink-soft" aria-live="polite">
                  {seedLog.map((l, i) => (
                    <li key={i} className="py-0.5">
                      {l}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </section>
      )}

      <footer className="bg-ink px-5 py-12 text-white sm:px-8">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-6">
          <Logo tone="light" />
          <Link href="/start" className="btn-primary">
            Get support privately
          </Link>
        </div>
      </footer>
    </div>
  );
}
