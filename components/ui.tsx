"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { cx, initials } from "@/lib/helpers";
import { TAGS, TagId, HELPLINES } from "@/lib/constants";
import { Phone, LifeBuoy, Loader2 } from "lucide-react";

export function Logo({ href = "/", tone = "dark" }: { href?: string; tone?: "dark" | "light" }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="SafeCircle home">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
        <circle cx="13" cy="13" r="11.5" fill="none" stroke={tone === "dark" ? "#2C6A5C" : "#DDEBE5"} strokeWidth="1.5" strokeDasharray="3 3.2" />
        <circle cx="13" cy="13" r="5" fill={tone === "dark" ? "#15202A" : "#fff"} />
      </svg>
      <span className={cx("font-display text-[19px] font-semibold tracking-tight", tone === "dark" ? "text-ink" : "text-white")}>SafeCircle</span>
    </Link>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-ink-faint" role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function TagChip({ id, active = true, onClick }: { id: TagId; active?: boolean; onClick?: () => void }) {
  const cls = cx("chip border", active ? "border-haven/30 bg-haven-soft text-haven-deep" : "border-line-strong bg-paper text-ink-faint");
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cx(cls, "transition-colors hover:border-haven")} aria-pressed={active}>
        {TAGS[id].label}
      </button>
    );
  return <span className={cls}>{TAGS[id].label}</span>;
}

export function Badge({ tone, children }: { tone: "urgent" | "attention" | "neutral" | "good" | "staff" | "sealed"; children: ReactNode }) {
  const map = {
    urgent: "bg-alarm-soft text-alarm",
    attention: "bg-amber-soft text-amber",
    neutral: "bg-mist text-ink-soft border border-line",
    good: "bg-haven-soft text-haven-deep",
    staff: "bg-slateblue-soft text-slateblue",
    sealed: "bg-ink text-white",
  } as const;
  return <span className={cx("chip", map[tone])}>{children}</span>;
}

export function Avatar({ name, tone = "ink" }: { name: string; tone?: "ink" | "haven" | "staff" }) {
  const bg = tone === "haven" ? "bg-haven" : tone === "staff" ? "bg-slateblue" : "bg-ink";
  return (
    <span className={cx("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white", bg)} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function CrisisPanel({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-lg border border-alarm/30 bg-alarm-soft p-4 animate-fade-in" role="alert">
      <div className="flex items-start gap-3">
        <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-alarm" aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold text-alarm">If you are in danger right now, please reach out immediately.</p>
          {!compact && (
            <p className="mt-1 text-[14px] text-ink-soft">
              You can keep writing here too. Your case will be marked urgent so a Circle Lead sees it first.
            </p>
          )}
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {HELPLINES.map((h) => (
              <li key={h.number}>
                <a href={`tel:${h.number.replace(/-/g, "")}`} className="flex items-center gap-2 rounded border border-alarm/20 bg-paper px-3 py-2 hover:border-alarm/50">
                  <Phone className="h-4 w-4 text-alarm" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold text-ink">{h.number}</span>
                    <span className="block truncate text-[12px] text-ink-soft">{h.name}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden className="mb-4">
        <circle cx="28" cy="28" r="26" fill="none" stroke="#C3CCC6" strokeDasharray="3 5" />
        <circle cx="28" cy="28" r="8" fill="#DDEBE5" />
      </svg>
      <h3 className="text-[18px] font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-[14px] text-ink-soft">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="rounded border border-alarm/25 bg-alarm-soft px-3 py-2 text-[13px] text-alarm" role="alert">
      {children}
    </p>
  );
}

export function friendlyAuthError(e: any): string {
  const code: string = e?.code ?? "";
  if (code.includes("email-already-in-use")) return "An account with this email already exists. Sign in instead.";
  if (code.includes("invalid-email")) return "That email address doesn't look right.";
  if (code.includes("weak-password")) return "Use a password with at least 6 characters.";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "Email or password is incorrect.";
  if (code.includes("operation-not-allowed")) return "This sign-in method isn't switched on in Firebase yet.";
  if (code.includes("credential-already-in-use")) return "That email is already linked to another account.";
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a minute and try again.";
  return e?.message ?? "Something went wrong. Try again.";
}
