"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { EyeOff, LogOut, UserRound } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import { Logo } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { cx } from "@/lib/helpers";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="student">
      <Shell>{children}</Shell>
    </RoleGuard>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const nav = [
    { href: "/student", label: "My space" },
    { href: "/student/account", label: "Privacy" },
  ];

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-8">
            <Logo href="/student" />
            <nav className="hidden gap-1 sm:flex">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cx(
                    "rounded-xl px-3.5 py-2 text-[14.5px] font-medium tracking-airy",
                    pathname === n.href ? "bg-paper text-ink" : "text-ink-soft hover:text-ink"
                  )}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="hidden items-center gap-2 rounded-xl bg-paper py-1.5 pl-1.5 pr-3.5 text-[13px] md:inline-flex"
              title="This is the only name staff see until you share your identity."
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white">
                {user?.isAnonymous ? <EyeOff className="h-3.5 w-3.5" aria-hidden /> : <UserRound className="h-3.5 w-3.5" aria-hidden />}
              </span>
              Staff see you as <strong className="font-semibold">{profile?.alias}</strong>
            </span>
            <button
              onClick={async () => {
                if (
                  user?.isAnonymous &&
                  !window.confirm("You started anonymously. If you sign out before adding an email, you won't be able to open your case again. Sign out anyway?")
                )
                  return;
                await logout();
                router.replace("/");
              }}
              className="rounded-full p-2.5 text-ink-soft hover:bg-paper hover:text-ink"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-page gap-1 px-5 pb-2 sm:hidden">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={cx("rounded-xl px-3 py-1.5 text-[13.5px] font-medium", pathname === n.href ? "bg-paper" : "text-ink-soft")}>
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-page px-5 pb-28 pt-10 sm:px-8">{children}</main>
    </div>
  );
}
