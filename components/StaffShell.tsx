"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { circleById } from "@/lib/constants";
import { cx } from "@/lib/helpers";
import { Avatar, Logo } from "./ui";

export default function StaffShell({ nav, children }: { nav: { href: string; label: string; icon: any }[]; children: React.ReactNode }) {
  const { profile, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const roleLabel = profile?.role === "lead" ? "Circle Lead" : circleById(profile?.department ?? "")?.name ?? "Department";

  async function out() {
    await logout();
    router.replace("/staff");
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden flex-col bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="px-5 py-5">
          <Logo tone="light" href={nav[0].href} />
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {nav.map((n) => {
            const active = pathname === n.href || (n.href !== nav[0].href && pathname.startsWith(n.href)) || (n.href === nav[0].href && pathname.startsWith(n.href + "/case"));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "flex items-center gap-2.5 rounded px-3 py-2 text-[14px] font-semibold",
                  active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                )}
              >
                <n.icon className="h-4 w-4" aria-hidden /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-2.5">
            <Avatar name={profile?.name ?? "Staff"} tone="staff" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold">{profile?.name}</p>
              <p className="truncate text-[12px] text-white/55">{roleLabel}</p>
            </div>
            <button onClick={out} className="rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <header className="flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
        <Logo tone="light" href={nav[0].href} />
        <div className="flex items-center gap-2 text-[13px] text-white/70">
          {roleLabel}
          <button onClick={out} className="rounded p-1.5 text-white/70 hover:bg-white/10" aria-label="Sign out">
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </header>

      <main className="min-w-0 px-5 py-7 sm:px-8 lg:py-9">{children}</main>
    </div>
  );
}
