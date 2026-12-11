"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, Compass, Loader2, LogOut, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_MODE, DemoKey, demoKeyFor, enterAs } from "@/lib/demo";
import { circleById } from "@/lib/constants";
import { cx } from "@/lib/helpers";

/** Floating control on every screen: shows who you are and switches role in one click. */
export default function DemoSwitcher() {
  const { user, profile, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<DemoKey | null>(null);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => panel.current && !panel.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (!DEMO_MODE || pathname === "/demo" || pathname === "/journey" || pathname === "/") return null;

  const current = demoKeyFor(user?.email);
  const label = !profile
    ? "Not signed in"
    : profile.role === "student"
    ? user?.isAnonymous
      ? "Anonymous student"
      : "Student"
    : profile.role === "lead"
    ? "Wellbeing lead"
    : circleById(profile.department ?? "")?.name ?? "Department";

  async function switchTo(k: DemoKey) {
    setBusy(k);
    setError("");
    try {
      const home = await enterAs(k);
      setOpen(false);
      router.push(home);
    } catch (e: any) {
      setError(e?.message ?? "Couldn't switch.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div ref={panel} className="fixed bottom-4 right-4 z-50 flex flex-col items-end print:hidden">
      {open && (
        <div className="mb-2 w-[310px] rounded-xl border border-ink bg-white p-3 animate-fade-in" role="dialog" aria-label="Switch demo role">
          <div className="flex items-center justify-between px-1 pb-2">
            <p className="text-[13px] font-semibold tracking-airy text-ink">View the platform as</p>
            <button onClick={() => setOpen(false)} className="rounded-full p-1 text-ink-faint hover:bg-paper" aria-label="Close">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {user?.isAnonymous && <p className="mb-2 bg-amber-soft px-2.5 py-1.5 text-[12px] text-amber">Switching ends this anonymous session.</p>}
          <ul className="space-y-0.5">
            {DEMO_ACCOUNTS.map((a) => {
              const active = current === a.key;
              return (
                <li key={a.key}>
                  <button
                    onClick={() => switchTo(a.key)}
                    disabled={!!busy || active}
                    className={cx(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[14px]",
                      active ? "bg-lime font-semibold text-ink" : "hover:bg-paper"
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{a.title}</span>
                      <span className="block truncate text-[12px] text-ink-soft">{a.person.replace(" (shown to staff as a random alias)", "")}</span>
                    </span>
                    {busy === a.key ? (
                      <Loader2 className="h-4 w-4 animate-spin text-ink-faint" aria-hidden />
                    ) : active ? (
                      <span className="text-[11.5px]">You</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {error && <p className="mt-2 px-1 text-[12px] text-alarm">{error}</p>}
          <div className="mt-2 flex gap-1 border-t border-line pt-2">
            <Link href="/journey" onClick={() => setOpen(false)} className="btn-ghost flex-1 py-2 text-[13px]">
              <Compass className="h-4 w-4" aria-hidden /> The journey
            </Link>
            {profile && (
              <button
                onClick={async () => {
                  await logout();
                  setOpen(false);
                  router.push("/");
                }}
                className="btn-ghost flex-1 py-2 text-[13px]"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Sign out
              </button>
            )}
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-ink bg-ink py-2.5 pl-3.5 pr-4 text-[13px] font-semibold tracking-airy text-white hover:bg-[#2a2a24]"
      >
        <ArrowLeftRight className="h-4 w-4" aria-hidden />
        <span className="text-white/55">Viewing as</span>
        <span>{label}</span>
      </button>
    </div>
  );
}
