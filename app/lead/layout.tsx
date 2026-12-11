"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Inbox, LayoutGrid } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import DashShell from "@/components/DashShell";
import Toasts, { ToastItem } from "@/components/Toast";
import { useAuth } from "@/lib/auth";
import { LeadDataProvider, useLeadData } from "@/lib/lead-context";

export default function LeadLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="lead">
      <LeadDataProvider>
        <Shell>{children}</Shell>
      </LeadDataProvider>
    </RoleGuard>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { profile, logout } = useAuth();
  const { cases, actions, loading } = useLeadData();
  const router = useRouter();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const known = useRef<Set<string> | null>(null);

  // A new case arriving while the lead is working pops up as a live alert.
  useEffect(() => {
    if (loading) return;
    if (!known.current) {
      known.current = new Set(cases.map((c) => c.id));
      return;
    }
    const fresh = cases.filter((c) => !known.current!.has(c.id));
    fresh.forEach((c) => {
      known.current!.add(c.id);
      const t: ToastItem = {
        id: c.id,
        title: c.urgent ? `Urgent case from ${c.alias}` : `New case from ${c.alias}`,
        body: c.title,
        href: `/lead/case/${c.id}`,
        cta: "Open case",
      };
      setToasts((x) => [t, ...x].slice(0, 3));
      setTimeout(() => setToasts((x) => x.filter((y) => y.id !== c.id)), 12000);
    });
  }, [cases, loading]);

  const open = cases.filter((c) => c.status !== "resolved");
  const unassigned = open.filter((c) => !c.leadUid).length;
  const openTasks = actions.filter((a) => a.status === "open").length;

  return (
    <DashShell
      tone="staff"
      person={profile?.name ?? "Circle Lead"}
      role="Circle Lead"
      onSignOut={async () => {
        await logout();
        router.replace("/staff");
      }}
      nav={[
        { href: "/lead", label: "Overview", icon: LayoutGrid, exact: true },
        { href: "/lead/cases", label: "Case queue", icon: Inbox, badge: unassigned, also: ["/lead/case/"] },
        { href: "/lead/departments", label: "Departments", icon: Building2, badge: openTasks },
      ]}
    >
      {children}
      <Toasts items={toasts} onClose={(id) => setToasts((x) => x.filter((y) => y.id !== id))} />
    </DashShell>
  );
}
