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
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden flex-col bg-forest text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="px-6 py-6">
          <Logo tone="light" href={nav[0].href} />
          <p className="mt-1 pl-[38px] text-[12px] tracking-airy text-white/55">Staff workspace</p>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((n) => {
            const active = pathname === n.href || pathname.startsWith(n.href + "/");
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-medium tracking-airy",
                  active ? "bg-lime text-ink" : "text-white/70 hover:bg-forest-grove hover:text-white"
                )}
              >
                <n.icon className="h-4 w-4" aria-hidden /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={profile?.name ?? "Staff"} tone="lime" size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold">{profile?.name}</p>
              <p className="truncate text-[12.5px] text-white/60">{roleLabel}</p>
            </div>
            <button onClick={out} className="rounded-full p-2 text-white/60 hover:bg-forest-grove hover:text-white" aria-label="Sign out" title="Sign out">
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <header className="flex items-center justify-between bg-forest px-4 py-3 lg:hidden">
        <Logo tone="light" href={nav[0].href} />
        <div className="flex items-center gap-2 text-[13px] text-white/75">
          {roleLabel}
          <button onClick={out} className="rounded-full p-1.5 text-white/75 hover:bg-forest-grove" aria-label="Sign out">
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </header>

      <main className="min-w-0 px-5 pb-28 pt-8 sm:px-10 lg:pt-12">{children}</main>
    </div>
  );
}
