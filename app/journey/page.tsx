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
  ["Anonymous first", "Start with no name, email or roll number. Reveal identity later, only when you choose and only on the case you choose."],
  ["The student holds the key", "My Circle: the student switches each team in or out, and can change it any time. Consent is enforced by the database, not just hidden on screen."],
  ["Tasks, not secrets", "Departments receive an action card like “hold the attendance penalty”. They never see the story behind it."],
  ["One case, one Circle Lead", "Ragging, attendance and marks are one problem, not three tickets. One person owns it and coordinates everyone."],
  ["The 24-hour promise", "Every student sees when a human will reach them, and a live tracker of every task. Untouched cases rise to the top for staff."],
  ["Every view is visible", "Each time staff open a case, read a story or complete a task, the student sees it in “Who viewed”."],
  ["Help while you wait", "A one-tap daily check-in (shared with the Circle Lead only) and short, practical self-help matched to what the student wrote."],
];

const STEPS: { who: DemoKey; title: string; happens: string; innovation: string; solves: string; go: string }[] = [
  {
    who: "student",
    title: "Dhruv starts privately",
    happens: "He chooses “Stay fully anonymous”. No email, no roll number. Staff will only ever see “Calm River”.",
    innovation: "Anonymous first",
    solves: "Fear of being identified no longer stops students asking for help.",
    go: "/student",
  },
  {
    who: "student",
    title: "He tells his story once",
    happens: "He writes about the ragging, the skipped classes, the attendance warning and falling marks. SafeCircle tags it Ragging, Attendance, Academics, Hostel.",
    innovation: "One case, one Circle Lead",
    solves: "No more repeating a painful story to each of the 12 departments.",
    go: "/student/new",
  },
  {
    who: "student",
    title: "He chooses his circle",
    happens: "Counselling and the anti-ragging committee can read the story. Attendance and his tutor are in the circle, but for tasks only. The hostel is left out.",
    innovation: "The student holds the key",
    solves: "Students decide exactly who knows what.",
    go: "/student/new",
  },
  {
    who: "lead",
    title: "A Circle Lead picks it up",
    happens: "Ms. Anjali Sharma sees the case at the top of her queue, opens it (logged for Dhruv), takes it and writes back within hours, with one tap on a quick reply.",
    innovation: "The 24-hour promise",
    solves: "From a 3-week wait to a named human in charge the same day.",
    go: "/lead",
  },
  {
    who: "student",
    title: "Dhruv shares his identity",
    happens: "Feeling safer, he shares his name and roll number on this case only, so the attendance office can act.",
    innovation: "Anonymous first",
    solves: "Identity becomes a choice, not a price of entry.",
    go: "/student",
  },
  {
    who: "lead",
    title: "Action cards go out",
    happens: "“Hold attendance penalty” to the attendance office, “Book a first counselling session” to counselling. Teams outside the circle can't even be chosen.",
    innovation: "Tasks, not secrets",
    solves: "Twelve departments act together on one case, each knowing only what it must.",
    go: "/lead",
  },
  {
    who: "attendance",
    title: "Attendance acts without the story",
    happens: "Mr. Suresh Kumar sees “Dhruv · Roll 2241: hold attendance penalty”. No reason, no story. He presses Mark done.",
    innovation: "Tasks, not secrets",
    solves: "Dhruv isn't punished for attendance, and his private story never spreads.",
    go: "/dept",
  },
  {
    who: "counselling",
    title: "Counselling starts with context",
    happens: "Dr. Meera Iyer reads the story Dhruv shared with counselling, so the first session starts where he is. The view is logged.",
    innovation: "Every view is visible",
    solves: "Sessions start faster, and the student never re-explains.",
    go: "/dept",
  },
  {
    who: "student",
    title: "Dhruv sees every step",
    happens: "His tracker turns green task by task. “Who viewed” lists everyone who opened his case. Meanwhile he checks in daily and uses the breathing guide.",
    innovation: "Help while you wait",
    solves: "Trust: nothing happens behind his back, and he's never left with nothing.",
    go: "/student",
  },
];

const MATRIX: [string, string, string, string, string][] = [
  // what, student, circle lead, story-reader dept, task-only dept
  ["The story", "Yes", "Yes", "Only if allowed", "Never"],
  ["Name and roll number", "Yes", "After reveal", "After reveal", "After reveal, on the task"],
  ["Action cards", "Their own", "All on the case", "Their team's", "Their team's"],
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
          <h1 className="mt-4 animate-rise [animation-delay:80ms] max-w-[17ch] text-[46px] sm:text-[64px] lg:text-[74px]">One student. One story. Every door opens.</h1>
          <p className="mt-6 max-w-[60ch] text-[18px] leading-relaxed text-ink-soft">
            Follow Dhruv, a second-year being ragged in his hostel, from the moment he decides to ask for help to the moment he sees every task done. Each step shows the
            innovation behind it and the problem it solves.
          </p>
        </div>
      </section>

      {/* problem -> answer */}
      <section className="bg-paper px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-page rounded-3xl bg-forest px-8 py-12 text-white sm:px-14">
          <h2 className="display max-w-[26ch] text-[32px] text-white sm:text-[42px]">The brief&rsquo;s three numbers, and SafeCircle&rsquo;s answer to each.</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              ["40%", "rise in referrals", "Students start anonymously and get help while they wait, so more can ask without overwhelming counsellors."],
              ["12", "fragmented departments", "One case and one Circle Lead coordinate all of them through action cards."],
              ["3 weeks", "to a first appointment", "A named human within 24 hours, and quick fixes like an attendance hold the same day."],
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
            Nine moments, four people, one case.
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

      {/* innovations */}
      <section className="bg-paper px-5 py-24 sm:px-8" aria-labelledby="innov">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">What&rsquo;s new here</p>
          <h2 id="innov" className="display mt-3 max-w-[24ch] text-[36px] sm:text-[48px]">
            Existing tools give staff the full view. SafeCircle gives the student the key.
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
                  <th className="py-4 pr-4 font-semibold">Circle Lead</th>
                  <th className="py-4 pr-4 font-semibold">Counselling, anti-ragging</th>
                  <th className="py-4 font-semibold">Attendance, tutor, hostel</th>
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
              <strong className="font-semibold">Presenting tip:</strong> each browser tab keeps its own sign-in. Open the student in one tab and the Circle Lead in another, and
              watch a new case appear on the lead&rsquo;s screen the moment the student sends it.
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
                  Six more students write their stories, the Circle Lead replies and sends tasks, departments complete them. Everything goes through the normal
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
