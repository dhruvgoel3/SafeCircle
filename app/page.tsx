"use client";

import Link from "next/link";
import { Check, EyeOff, KeyRound, ListChecks, ScrollText } from "lucide-react";
import CircleViz from "@/components/CircleViz";
import { CrisisPanel, Logo } from "@/components/ui";
import { CountUp, Reveal } from "@/components/Motion";
import { useAuth, homeFor } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/demo";

const demoConsent = { accounts: false, placement: false, counselling: true, anti_ragging: true, attendance: true, academics: false, hostel: false };

export default function Landing() {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      {/* announcement strip */}
      <div className="bg-black px-5 py-2.5 text-center text-[13.5px] text-white">
        Built for the ServiceNow student-wellbeing challenge.{" "}
        <Link href="/journey" className="font-semibold text-lime underline underline-offset-4">
          See the full journey
        </Link>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-page items-center justify-between px-5 py-4 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-[15px] font-medium tracking-airy md:flex">
            <a href="#how" className="hover:underline hover:underline-offset-4">
              How it works
            </a>
            <Link href="/journey" className="hover:underline hover:underline-offset-4">
              The journey
            </Link>
            <Link href="/staff" className="hover:underline hover:underline-offset-4">
              For university staff
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            {profile ? (
              <Link href={homeFor(profile.role)} className="btn-primary">
                Open my dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost hidden sm:inline-flex">
                  Sign in
                </Link>
                <Link href="/start" className="btn-primary">
                  Get support
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* hero */}
      <section className="px-5 pb-0 pt-16 text-center sm:px-8 sm:pt-24">
        <p className="eyebrow animate-rise">Student wellbeing, joined up</p>
        <h1 className="mx-auto mt-5 max-w-[16ch] animate-rise text-[46px] [animation-delay:80ms] sm:text-[64px] lg:text-[74px]">Tell it once. Every team moves together.</h1>
        <p className="mx-auto mt-6 max-w-[58ch] animate-rise text-[18px] leading-relaxed text-ink-soft [animation-delay:160ms]">
          Write what&rsquo;s going on, once. SafeCircle AI turns it into tasks for every department that can help, running in parallel. You check the plan,
          remove any team, and stay in control of who knows what.
        </p>
        <div className="mt-9 flex animate-rise flex-wrap justify-center gap-3 [animation-delay:240ms]">
          <Link href="/start" className="btn-primary px-7 py-3.5 text-[16px]">
            Get support privately
          </Link>
          <Link href="/login" className="btn-quiet px-7 py-3.5 text-[16px]">
            Continue my case
          </Link>
        </div>
        <p className="mt-4 text-[13.5px] text-ink-faint">No name, roll number or email needed to start.</p>
      </section>

      {/* product embed */}
      <section className="relative mt-16 px-5 sm:px-8">
        <div className="absolute inset-x-0 bottom-0 top-1/3 bg-paper" aria-hidden />
        <div className="relative mx-auto max-w-[1040px] animate-rise overflow-hidden rounded-xl border border-ink/15 bg-white [animation-delay:320ms]">
          <div className="flex items-center gap-2 border-b border-line px-5 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
            <span className="ml-3 text-[12.5px] text-ink-faint">safecircle / my case SC-7F3K</span>
          </div>
          <div className="grid gap-0 text-left md:grid-cols-[1fr_1.1fr]">
            <div className="border-b border-line p-7 md:border-b-0 md:border-r">
              <div className="flex flex-wrap gap-1.5">
                <span className="chip bg-ink text-white">Identity sealed</span>
                <span className="chip border border-line-strong">Ragging</span>
                <span className="chip border border-line-strong">Attendance</span>
              </div>
              <p className="mt-4 text-[22px] font-light leading-snug">Seniors in Block C have been ragging me for three weeks</p>
              <ol className="stagger mt-6 space-y-4">
                {[
                  ["Plan confirmed by you", "3 tasks sent in parallel, 40 seconds after writing", true],
                  ["Attendance office: hold penalty", "Done, the same day", true],
                  ["Counselling: first session", "In progress, due Monday", false],
                  ["Anti-ragging: confidential inquiry", "Starts after your room change", false],
                ].map(([t, d, done]) => (
                  <li key={t as string} className="flex gap-3">
                    <span
                      className={
                        done
                          ? "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink bg-lime"
                          : "mt-0.5 h-6 w-6 shrink-0 rounded-full border border-line-strong"
                      }
                    >
                      {done ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                    </span>
                    <span>
                      <span className="block text-[14px] font-semibold">{t}</span>
                      <span className="block text-[12.5px] text-ink-faint">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-col items-center justify-center bg-paper p-6">
              <CircleViz consent={demoConsent} centerLabel="You" animate size={330} />
              <p className="mt-1 max-w-[40ch] text-center text-[13px] text-ink-soft">
                SafeCircle AI sits at the centre. Counselling and anti-ragging can read the story; the attendance office only gets a task.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* problem */}
      <section className="bg-paper px-5 pb-24 pt-20 sm:px-8">
        <Reveal className="mx-auto max-w-page">
          <div className="rounded-3xl bg-forest px-8 py-12 text-white sm:px-14">
            <p className="text-[14px] font-semibold tracking-airy text-white/70">The problem universities face</p>
            <h2 className="display mt-3 max-w-[24ch] text-[34px] text-white sm:text-[44px]">A wellbeing crisis nobody can fully see.</h2>
            <dl className="mt-10 grid gap-8 sm:grid-cols-3">
              {[
                ["40%", "rise in mental-health referrals"],
                ["12", "departments, each holding one piece of the story"],
                ["3 weeks", "typical wait for a first appointment"],
              ].map(([n, l]) => (
                <div key={n} className="border-t border-white/20 pt-5">
                  <dt className="text-[52px] font-light leading-none text-lime">{n === "40%" ? <CountUp value={40} suffix="%" duration={1400} /> : n === "12" ? <CountUp value={12} duration={1400} /> : n}</dt>
                  <dd className="mt-3 text-[15px] text-white/80">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </section>

      {/* how */}
      <section id="how" className="scroll-mt-24 px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">How it works</p>
          <h2 className="display mt-3 max-w-[22ch] text-[36px] sm:text-[48px]">From &ldquo;I&rsquo;m not okay&rdquo; to real help in minutes, not weeks.</h2>
          <Reveal><ol className="mt-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {[
              [EyeOff, "Start privately", "No email needed. Staff only ever see a name like “Quiet Falcon” until you choose otherwise."],
              [ScrollText, "Tell your story once", "Write it the way it comes. SafeCircle AI splits it into tasks for the teams that can help, and explains why."],
              [KeyRound, "Check the plan", "See every team and task before anything is sent. Remove any team. Record teams wait for your roll number."],
              [ListChecks, "Watch it move", "Tasks run in parallel and unlock each other. Urgent cases and anything stuck go straight to a human."],
            ].map(([Icon, t, d]: any, i) => (
              <li key={t} className="group bg-white p-7 transition-colors hover:bg-lime">
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5" aria-hidden />
                  <span className="text-[13px] font-semibold text-ink-faint">{i + 1}</span>
                </div>
                <h3 className="mt-8 text-[20px] font-medium">{t}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{d}</p>
              </li>
            ))}
          </ol></Reveal>
        </div>
      </section>

      {/* three views */}
      <section className="bg-paper px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-page">
          <p className="eyebrow">One case, AI-coordinated, human in the loop</p>
          <h2 className="display mt-3 max-w-[24ch] text-[36px] sm:text-[48px]">Each person sees only what they need to act.</h2>
          <Reveal className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              ["The student", "Their story, a live tracker and every view of their case.", "“Seniors in Block C have been ragging me for three weeks. I stopped going to morning classes…”"],
              ["The wellbeing lead", "Only the cases that need a person: high risk, a flag, an overdue task.", "Swift Kestrel, high risk. Hostel flagged: no free room this week. Step in."],
              ["The attendance office", "One task. No story, no reason, nothing to gossip about.", "Roll 2241. Hold attendance penalty while a support case is active. Mark done."],
            ].map(([who, sees, sample]) => (
              <article key={who} className="lift bg-white p-7">
                <h3 className="text-[22px] font-light">{who}</h3>
                <p className="mt-2 min-h-[48px] text-[14.5px] text-ink-soft">{sees}</p>
                <p className="mt-6 border-l-2 border-lime pl-4 text-[14px] leading-relaxed text-ink">{sample}</p>
              </article>
            ))}
          </Reveal>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/journey" className="btn-dark">
              Walk through the full journey
            </Link>
            {DEMO_MODE && (
              <Link href="/staff" className="btn-quiet">
                Open the staff workspace
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* help now */}
      <section className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-page">
          <CrisisPanel compact />
        </div>
      </section>

      <footer className="bg-ink text-white">
        <div className="mx-auto flex max-w-page flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo tone="light" />
            <p className="mt-2 text-[13px] text-white/55">Student wellbeing case management. ServiceNow challenge, December 2026.</p>
          </div>
          <nav className="flex flex-wrap gap-6 text-[14px] text-white/80">
            <Link href="/start" className="hover:text-white">
              Get support
            </Link>
            <Link href="/journey" className="hover:text-white">
              The journey
            </Link>
            <Link href="/staff" className="hover:text-white">
              Staff sign in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
