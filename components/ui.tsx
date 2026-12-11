"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { cx, initials } from "@/lib/helpers";
import { TAGS, TagId, HELPLINES } from "@/lib/constants";
import { Phone, Loader2 } from "lucide-react";
import { CountUp } from "./Motion";

export function Logo({ href = "/", tone = "dark" }: { href?: string; tone?: "dark" | "light" }) {
  const ink = tone === "dark" ? "#11110D" : "#FFFFFF";
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="SafeCircle home">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="14" cy="14" r="12.5" fill="none" stroke={ink} strokeWidth="1.25" strokeDasharray="2.5 3" />
        <circle cx="14" cy="14" r="6" fill="#D1F470" />
        <circle cx="14" cy="14" r="2.2" fill="#11110D" />
      </svg>
      <span className={cx("text-[19px] font-semibold tracking-[0.01em]", tone === "dark" ? "text-ink" : "text-white")}>SafeCircle</span>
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
  const cls = cx("chip border", active ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink-soft");
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cx(cls, "transition-colors hover:border-ink")} aria-pressed={active}>
        {TAGS[id].label}
      </button>
    );
  return <span className={cls}>{TAGS[id].label}</span>;
}

export function Badge({ tone, children }: { tone: "urgent" | "attention" | "neutral" | "good" | "staff" | "sealed"; children: ReactNode }) {
  const map = {
    urgent: "bg-alarm text-white",
    attention: "bg-amber-soft text-amber",
    neutral: "bg-white text-ink-soft border border-line-strong",
    good: "bg-lime text-ink",
    staff: "bg-forest text-white",
    sealed: "bg-ink text-white",
  } as const;
  return <span className={cx("chip", map[tone])}>{children}</span>;
}

export function Avatar({ name, tone = "ink", size = 32 }: { name: string; tone?: "ink" | "lime" | "forest"; size?: number }) {
  const cls = tone === "lime" ? "bg-lime text-ink" : tone === "forest" ? "bg-forest text-white" : "bg-ink text-white";
  return (
    <span
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-normal", cls)}
      style={{ width: size, height: size, fontSize: Math.max(10, size / 3) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function CrisisPanel({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-3xl bg-forest p-6 text-white animate-fade-in sm:p-8" role="alert">
      <p className="text-[18px] font-semibold text-white">If you are in danger right now, please reach out immediately.</p>
      {!compact && (
        <p className="mt-1 max-w-[60ch] text-[14px] text-white/75">
          You can keep writing here too. Your case will be marked urgent so a Circle Lead sees it first.
        </p>
      )}
      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {HELPLINES.map((h) => (
          <li key={h.number}>
            <a href={`tel:${h.number.replace(/-/g, "")}`} className="flex items-center gap-3 rounded-xl bg-forest-grove px-4 py-3 hover:bg-[#365a3d]">
              <Phone className="h-4 w-4 text-lime" aria-hidden />
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold text-lime">{h.number}</span>
                <span className="block truncate text-[12.5px] text-white/75">{h.name}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-16 text-center">
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden className="mb-5">
        <circle cx="32" cy="32" r="30" fill="none" stroke="#11110D" strokeOpacity="0.25" strokeDasharray="3 5" />
        <circle cx="32" cy="32" r="10" fill="#D1F470" />
      </svg>
      <h3 className="text-[22px] font-light">{title}</h3>
      <p className="mt-2 max-w-sm text-[14.5px] text-ink-soft">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="border-l-2 border-alarm bg-alarm-soft px-3 py-2 text-[13.5px] text-alarm" role="alert">
      {children}
    </p>
  );
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: string; tone?: "alarm" | "amber" }) {
  return (
    <div className="bg-paper px-6 py-5 transition-colors hover:bg-[#efefea]">
      <p className="text-[13px] font-semibold tracking-airy text-ink-soft">{label}</p>
      <p className={cx("mt-2 text-[40px] font-light leading-none", tone === "alarm" ? "text-alarm" : tone === "amber" ? "text-amber" : "text-ink")}>
        {typeof value === "number" ? <CountUp value={value} /> : value}
      </p>
      {note && <p className="mt-2 text-[12.5px] text-ink-faint">{note}</p>}
    </div>
  );
}

export function friendlyAuthError(e: any): string {
  const code: string = e?.code ?? "";
  if (code.includes("email-already-in-use")) return "An account with this email already exists. Sign in instead.";
  if (code.includes("invalid-email")) return "That email address doesn't look right.";
  if (code.includes("weak-password")) return "Use a password with at least 6 characters.";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
    return "Email or password is incorrect.";
  if (code.includes("operation-not-allowed")) return "This sign-in method isn't switched on yet.";
  if (code.includes("credential-already-in-use")) return "That email is already linked to another account.";
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a minute and try again.";
  return e?.message ?? "Something went wrong. Try again.";
}

export { Link };
