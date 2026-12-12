"use client";

import { useRouter } from "next/navigation";
import { Inbox, LayoutGrid, ListChecks, Loader, MessageSquare, Users } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import DashShell from "@/components/DashShell";
import { useAuth } from "@/lib/auth";
import { DeptDataProvider, useDeptData } from "@/lib/dept-context";
import { circleById } from "@/lib/constants";

export default function DeptLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="dept">
      <DeptDataProvider>
        <Shell>{children}</Shell>
      </DeptDataProvider>
    </RoleGuard>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, logout } = useAuth();
  const router = useRouter();
  const { tasks, progress, notices } = useDeptData();
  const fresh = tasks.filter((a) => a.status === "open" && !a.acceptedAt).length;
  const working = tasks.filter((a) => (a.status === "open" && a.acceptedAt) || a.status === "blocked").length;
  const pending = progress.filter((p) => !p.closed).length;
  const unread = tasks.filter((a) => a.lastUpdate && !a.waitingOnStudent && a.status !== "done").length + notices.length;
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
        { href: "/dept", label: "Overview", icon: LayoutGrid, exact: true },
        { href: "/dept/new", label: "New cases", icon: Inbox, badge: fresh, also: ["/dept/story/"] },
        { href: "/dept/progress", label: "In progress", icon: Loader, badge: working },
        { href: "/dept/pending", label: "General pending", icon: ListChecks, badge: pending },
        { href: "/dept/messages", label: "Messages", icon: MessageSquare, badge: unread },
        { href: "/dept/community", label: "Communities", icon: Users },
      ]}
    >
      {children}
    </DashShell>
  );
}
