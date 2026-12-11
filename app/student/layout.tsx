"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderOpen, HeartPulse, LayoutGrid, LifeBuoy, MessageCircle, PenLine, ShieldCheck } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import DashShell from "@/components/DashShell";
import { useAuth } from "@/lib/auth";
import { StudentDataProvider, useStudentData } from "@/lib/student-context";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="student">
      <StudentDataProvider>
        <Shell>{children}</Shell>
      </StudentDataProvider>
    </RoleGuard>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, user, logout } = useAuth();
  const { cases, unread } = useStudentData();
  const router = useRouter();
  const open = cases.filter((c) => c.status !== "resolved").length;

  return (
    <DashShell
      tone="student"
      person={profile?.alias ?? "Student"}
      role={user?.isAnonymous ? "Anonymous, this device only" : "Private account"}
      onSignOut={async () => {
        if (
          user?.isAnonymous &&
          !window.confirm("You started anonymously. If you sign out before adding an email, you won't be able to open your case again. Sign out anyway?")
        )
          return;
        await logout();
        router.replace("/");
      }}
      cta={
        <Link href="/student/new" className="btn-primary w-full">
          <PenLine className="h-4 w-4" aria-hidden /> Tell your story
        </Link>
      }
      nav={[
        { href: "/student", label: "Overview", icon: LayoutGrid, exact: true },
        { href: "/student/cases", label: "My cases", icon: FolderOpen, badge: open, also: ["/student/case/"] },
        { href: "/student/messages", label: "Messages", icon: MessageCircle, badge: unread },
        { href: "/student/checkin", label: "Daily check-in", icon: HeartPulse },
        { href: "/student/help", label: "Help and self-care", icon: LifeBuoy },
        { href: "/student/account", label: "Privacy", icon: ShieldCheck },
      ]}
    >
      {children}
    </DashShell>
  );
}
