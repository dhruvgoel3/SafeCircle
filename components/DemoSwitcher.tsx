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

  if (!DEMO_MODE || pathname === "/demo") return null;

  const current = demoKeyFor(user?.email);
  const label = !profile
    ? "Not signed in"
    : profile.role === "student"
    ? user?.isAnonymous
      ? "Anonymous student"
      : "Student"
    : profile.role === "lead"
    ? "Circle Lead"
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
        <div className="mb-2 w-[300px] rounded-xl border border-line-strong bg-paper p-3 shadow-[0_12px_32px_rgba(21,32,42,0.16)] animate-fade-in" role="dialog" aria-label="Switch demo role">
          <div className="flex items-center justify-between px-1 pb-2">
            <p className="text-[13px] font-semibold text-ink-soft">Switch role</p>
            <button onClick={() => setOpen(false)} className="rounded p-1 text-ink-faint hover:bg-mist" aria-label="Close">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {user?.isAnonymous && <p className="mb-2 rounded bg-amber-soft px-2.5 py-1.5 text-[12px] text-amber">Switching ends this anonymous session.</p>}
          <ul className="space-y-0.5">
            {DEMO_ACCOUNTS.map((a) => {
              const active = current === a.key;
              return (
                <li key={a.key}>
                  <button
                    onClick={() => switchTo(a.key)}
                    disabled={!!busy || active}
                    className={cx(
                      "flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-[14px]",
                      active ? "bg-haven-wash font-semibold text-haven-deep" : "hover:bg-mist"
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{a.title}</span>
                      <span className="block truncate text-[12px] text-ink-faint">{a.person.replace(" (shown to staff as a random alias)", "")}</span>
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
            <Link href="/demo" onClick={() => setOpen(false)} className="btn-ghost flex-1 py-2 text-[13px]">
              <Compass className="h-4 w-4" aria-hidden /> Demo guide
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
        className="flex items-center gap-2 rounded-full border border-ink bg-ink py-2 pl-3 pr-4 text-[13px] font-semibold text-white shadow-[0_6px_20px_rgba(21,32,42,0.25)] hover:bg-ink/90"
      >
        <ArrowLeftRight className="h-4 w-4" aria-hidden />
        <span className="text-white/60">Demo</span>
        <span>{label}</span>
      </button>
    </div>
  );
}
