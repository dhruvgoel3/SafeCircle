"use client";

import { useRouter } from "next/navigation";
import { CheckCheck, Hourglass, ListChecks } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import DashShell from "@/components/DashShell";
import { useAuth } from "@/lib/auth";
import { useDeptActions } from "@/lib/data";
import { circleById } from "@/lib/constants";

export default function DeptLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="dept">
      <Shell>{children}</Shell>
    </RoleGuard>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, logout } = useAuth();
  const router = useRouter();
  const { items } = useDeptActions(profile?.department);
  const open = items.filter((a) => a.status === "open").length;
  const waiting = items.filter((a) => a.status === "blocked").length;
  const done = items.filter((a) => a.status === "done").length;
  return (
    <DashShell
      tone="staff"
      person={profile?.name ?? "Department"}
      role={circleById(profile?.department ?? "")?.name ?? "Department"}
      onSignOut={async () => {
        await logout();
        router.replace("/staff");
      }}
      nav={[
        { href: "/dept", label: "To do", icon: ListChecks, badge: open, exact: true },
        { href: "/dept/waiting", label: "Waiting to start", icon: Hourglass, badge: waiting },
        { href: "/dept/done", label: "Completed", icon: CheckCheck, badge: done },
      ]}
    >
      {children}
    </DashShell>
  );
}
