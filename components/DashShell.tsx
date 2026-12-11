"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { cx } from "@/lib/helpers";
import { Avatar, Logo } from "./ui";

export interface NavItem {
  href: string;
  label: string;
  icon: any;
  badge?: number;
  exact?: boolean;
  also?: string[]; // other path prefixes that should highlight this item
}

/**
 * One dashboard layout for every role: a sidebar where each feature has its own place,
 * so nothing is hidden behind tabs. Students get a light sidebar, staff a forest-green one.
 */
export default function DashShell({
  tone,
  nav,
  cta,
  person,
  role,
  onSignOut,
  children,
}: {
  tone: "student" | "staff";
  nav: NavItem[];
  cta?: ReactNode;
  person: string;
  role: string;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const dark = tone === "staff";
  const isActive = (n: NavItem) =>
    (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + "/")) || !!n.also?.some((p) => pathname.startsWith(p));

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {/* desktop sidebar */}
      <aside className={cx("hidden flex-col lg:sticky lg:top-0 lg:flex lg:h-screen", dark ? "bg-forest text-white" : "border-r border-line bg-paper")}>
        <div className="px-6 pb-6 pt-7">
          <Logo tone={dark ? "light" : "dark"} href={nav[0].href} />
          <p className={cx("mt-1 pl-[38px] text-[12px] tracking-airy", dark ? "text-white/55" : "text-ink-faint")}>{dark ? "Staff workspace" : "Your private space"}</p>
        </div>
        {cta && <div className="px-4 pb-5">{cta}</div>}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main">
          {nav.map((n) => {
            const active = isActive(n);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium tracking-airy transition-colors",
                  active
                    ? dark
                      ? "bg-lime text-ink"
                      : "bg-ink text-white"
                    : dark
                    ? "text-white/75 hover:bg-forest-grove hover:text-white"
                    : "text-ink-soft hover:bg-white hover:text-ink"
                )}
              >
                <n.icon className="h-[18px] w-[18px]" aria-hidden />
                <span className="flex-1">{n.label}</span>
                {!!n.badge && (
                  <span
                    className={cx(
                      "min-w-[22px] rounded-sm px-1.5 py-0.5 text-center text-[11.5px] font-semibold",
                      active ? (dark ? "bg-ink text-lime" : "bg-lime text-ink") : dark ? "bg-lime text-ink" : "bg-ink text-white"
                    )}
                  >
                    {n.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className={cx("border-t p-4", dark ? "border-white/10" : "border-line")}>
          <div className="flex items-center gap-3">
            <Avatar name={person} tone={dark ? "lime" : "ink"} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold">{person}</p>
              <p className={cx("truncate text-[12.5px]", dark ? "text-white/60" : "text-ink-faint")}>{role}</p>
            </div>
            <button
              onClick={onSignOut}
              className={cx("rounded-full p-2", dark ? "text-white/60 hover:bg-forest-grove hover:text-white" : "text-ink-soft hover:bg-white hover:text-ink")}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      {/* mobile header + nav */}
      <header className={cx("sticky top-0 z-30 lg:hidden", dark ? "bg-forest text-white" : "border-b border-line bg-white")}>
        <div className="flex items-center justify-between px-4 py-3">
          <Logo tone={dark ? "light" : "dark"} href={nav[0].href} />
          <button onClick={onSignOut} className="rounded-full p-2" aria-label="Sign out">
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3" aria-label="Main">
          {nav.map((n) => {
            const active = isActive(n);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium",
                  active ? (dark ? "bg-lime text-ink" : "bg-ink text-white") : dark ? "text-white/75" : "text-ink-soft"
                )}
              >
                <n.icon className="h-4 w-4" aria-hidden />
                {n.label}
                {!!n.badge && <span className="rounded-sm bg-lime px-1 text-[11px] font-semibold text-ink">{n.badge}</span>}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="min-w-0 px-5 pb-28 pt-8 sm:px-10 lg:pt-12">
        <div className="mx-auto max-w-[1120px]">{children}</div>
      </main>
    </div>
  );
}

/** Page header used on every dashboard page: small eyebrow, big light title, one line of help, optional action. */
export function PageHead({ eyebrow, title, help, action }: { eyebrow?: string; title: string; help?: string; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 text-[40px] sm:text-[50px]">{title}</h1>
        {help && <p className="mt-3 max-w-[60ch] text-[15.5px] text-ink-soft">{help}</p>}
      </div>
      {action}
    </header>
  );
}
