"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Hand, Inbox, LayoutGrid } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import DashShell from "@/components/DashShell";
import Toasts, { ToastItem } from "@/components/Toast";
import { useAuth } from "@/lib/auth";
import { LeadDataProvider, useHumanQueue, useLeadData } from "@/lib/lead-context";
import { useAutoSync } from "@/lib/useAutoSync";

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

  const queue = useHumanQueue();
  useAutoSync(cases, actions, !loading);

  // A case newly needing a person pops up as a live alert (high risk, flag, overdue, request).
  useEffect(() => {
    if (loading) return;
    const keyOf = (x: (typeof queue)[number]) => `${x.c.id}:${x.reasons.join("|")}`;
    if (!known.current) {
      known.current = new Set(queue.map(keyOf));
      return;
    }
    queue.forEach((x) => {
      const k = keyOf(x);
      if (known.current!.has(k)) return;
      known.current!.add(k);
      const t: ToastItem = {
        id: k,
        title: x.reasons.includes("High risk") ? `High-risk case: ${x.c.alias}` : `${x.c.alias}: ${x.reasons[0].toLowerCase()}`,
        body: x.c.title,
        href: `/lead/case/${x.c.id}`,
        cta: "Open case",
      };
      setToasts((y) => [t, ...y].slice(0, 3));
      setTimeout(() => setToasts((y) => y.filter((z) => z.id !== k)), 12000);
    });
  }, [queue, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = cases.filter((c) => c.status !== "resolved");
  const openTasks = actions.filter((a) => a.status === "open").length;

  return (
    <DashShell
      tone="staff"
      person={profile?.name ?? "Wellbeing lead"}
      role="Wellbeing lead"
      onSignOut={async () => {
        await logout();
        router.replace("/staff");
      }}
      nav={[
        { href: "/lead", label: "Overview", icon: LayoutGrid, exact: true },
        { href: "/lead/needs", label: "Needs a human", icon: Hand, badge: queue.length },
        { href: "/lead/cases", label: "All cases", icon: Inbox, badge: open.length, also: ["/lead/case/"] },
        { href: "/lead/departments", label: "Departments", icon: Building2, badge: openTasks },
      ]}
    >
      {children}
      <Toasts items={toasts} onClose={(id) => setToasts((x) => x.filter((y) => y.id !== id))} />
    </DashShell>
  );
}
