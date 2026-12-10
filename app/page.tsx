"use client";

import Link from "next/link";
import { EyeOff, KeyRound, ScrollText, ShieldCheck } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import { Logo } from "@/components/ui";
import { HELPLINES } from "@/lib/constants";
import { useAuth, homeFor } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/demo";

const demoConsent = { counselling: true, anti_ragging: true, attendance: true, academics: false, hostel: false };

export default function Landing() {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1 text-[14px]">
          {profile ? (
            <Link href={homeFor(profile.role)} className="btn-quiet">
              Open my dashboard
            </Link>
          ) : (
            <>
              {DEMO_MODE && (
                <Link href="/demo" className="btn-ghost">
                  Demo guide
                </Link>
              )}
              <Link href="/staff" className="btn-ghost">
                Staff sign in
              </Link>
              <Link href="/login" className="btn-quiet">
                Student sign in
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14">
        <div>
          <h1 className="text-[44px] font-semibold leading-[1.02] sm:text-[60px] lg:text-[68px]">
            Tell it once.
            <br />
            Choose who&rsquo;s in your circle.
          </h1>
          <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-ink-soft">
            SafeCircle is a private way to ask your university for help. Start without giving your name, share your story one time, and decide
            exactly which teams can read it and which only get a task.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/start" className="btn-primary px-6 py-3 text-[15px]">
              Get support
            </Link>
            <Link href={DEMO_MODE ? "/demo" : "/login"} className="btn-quiet px-6 py-3 text-[15px]">
              {DEMO_MODE ? "Try every role" : "Continue my case"}
            </Link>
          </div>
          <ul className="mt-9 grid max-w-lg gap-3 text-[14px] text-ink-soft sm:grid-cols-2">
            <li className="flex items-center gap-2.5">
              <EyeOff className="h-4 w-4 text-haven" aria-hidden /> No name needed to start
            </li>
            <li className="flex items-center gap-2.5">
              <KeyRound className="h-4 w-4 text-haven" aria-hidden /> You hold the key to your story
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-haven" aria-hidden /> Departments get tasks, not secrets
            </li>
            <li className="flex items-center gap-2.5">
              <ScrollText className="h-4 w-4 text-haven" aria-hidden /> You see every time someone looks
            </li>
          </ul>
        </div>

        <figure className="panel relative mx-auto w-full max-w-[460px] p-6">
          <div className="flex justify-center">
            <CircleViz consent={demoConsent} centerLabel="Dhruv" animate size={380} />
          </div>
          <figcaption className="mt-2 border-t border-line pt-4 text-[13.5px] leading-relaxed text-ink-soft">
            <span className="font-semibold text-ink">Dhruv&rsquo;s circle.</span> Counselling and the anti-ragging committee can read his story
            (amber dot). The attendance office is in the circle too, but it only ever receives one task: hold the penalty.
          </figcaption>
        </figure>
      </section>

      {/* Three views */}
      <section className="border-y border-line bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <h2 className="max-w-[24ch] text-[32px] font-semibold leading-tight sm:text-[38px]">One case. Three people. Three very different views.</h2>
          <p className="mt-3 max-w-[60ch] text-ink-soft">
            Most systems give staff a full view of the student. SafeCircle gives each person only what they need to act, and the student decides the rest.
          </p>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <ViewCard who="The student" sees="Their whole story, the tracker and a log of every view.">
              <p className="text-[13px] text-ink-faint">Case SC-7F3K</p>
              <p className="mt-1 text-[14px] leading-relaxed">
                &ldquo;Seniors in Block C have been ragging me for three weeks. I stopped going to morning classes and now I&rsquo;ve got an
                attendance warning&hellip;&rdquo;
              </p>
              <div className="mt-3 space-y-1.5 text-[13px]">
                <Row done>Attendance hold applied</Row>
                <Row>Counselling on Monday, 11:00</Row>
              </div>
            </ViewCard>

            <ViewCard who="The Circle Lead" sees="The parts of the story the student allowed, and the tools to coordinate.">
              <p className="text-[13px] text-ink-faint">Steady River · identity sealed</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="chip bg-haven-soft text-haven-deep">Ragging</span>
                <span className="chip bg-haven-soft text-haven-deep">Attendance</span>
                <span className="chip bg-haven-soft text-haven-deep">Academics</span>
              </div>
              <div className="mt-3 rounded border border-line bg-mist px-3 py-2 text-[13px]">
                New action for the attendance office
                <br />
                <span className="text-ink-soft">&ldquo;Hold attendance penalty&rdquo;</span>
              </div>
            </ViewCard>

            <ViewCard who="The attendance office" sees="One task. No story, no reason, nothing to gossip about.">
              <p className="text-[13px] text-ink-faint">Roll 2241</p>
              <p className="mt-1 text-[15px] font-semibold">Hold attendance penalty while a support case is active</p>
              <p className="mt-1 text-[13px] text-ink-soft">Review by 15 Jan</p>
              <span className="btn-primary mt-3 px-3 py-1.5 text-[13px]">Mark done</span>
            </ViewCard>
          </div>
        </div>
      </section>

      {/* How it works: a real sequence, so it is numbered */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <h2 className="text-[32px] font-semibold sm:text-[38px]">How it works</h2>
        <ol className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Start privately", "Begin without an email, or with one that staff never see. You get a name like “Quiet Falcon”."],
            ["Tell your story once", "Write it the way it comes. SafeCircle spots what it involves and suggests who can help."],
            ["Choose your circle", "Switch each team on or off. Some can read your story, others only receive a task."],
            ["Track every step", "One Circle Lead coordinates. You see each task finish and every time someone views your case."],
          ].map(([t, d], i) => (
            <li key={t} className="border-t-2 border-ink pt-4">
              <span className="font-display text-[15px] font-semibold text-haven">{i + 1}</span>
              <h3 className="mt-1 text-[19px] font-semibold">{t}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo tone="light" />
            <p className="mt-2 text-[13px] text-white/60">Built for the ServiceNow student-wellbeing challenge, December 2026.</p>
          </div>
          <div className="text-[13px]">
            <p className="font-semibold text-white">Need help right now?</p>
            <p className="mt-1 text-white/75">
              {HELPLINES.map((h, i) => (
                <span key={h.number}>
                  {h.name}{" "}
                  <a className="font-semibold text-white underline-offset-2 hover:underline" href={`tel:${h.number.replace(/-/g, "")}`}>
                    {h.number}
                  </a>
                  {i < HELPLINES.length - 1 ? ", " : ""}
                </span>
              ))}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ViewCard({ who, sees, children }: { who: string; sees: string; children: React.ReactNode }) {
  return (
    <article className="flex flex-col">
      <h3 className="text-[19px] font-semibold">{who}</h3>
      <p className="mt-1 min-h-[42px] text-[14px] text-ink-soft">{sees}</p>
      <div className="mt-4 flex-1 rounded-lg border border-line bg-mist/60 p-4">{children}</div>
    </article>
  );
}

function Row({ done, children }: { done?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className={done ? "h-2 w-2 rounded-full bg-haven" : "h-2 w-2 rounded-full border border-ink-faint"} aria-hidden />
      <span className={done ? "text-ink" : "text-ink-soft"}>{children}</span>
    </div>
  );
}
