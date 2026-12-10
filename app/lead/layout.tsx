"use client";

import { Inbox } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import StaffShell from "@/components/StaffShell";

export default function LeadLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="lead">
      <StaffShell nav={[{ href: "/lead", label: "Cases", icon: Inbox }]}>{children}</StaffShell>
    </RoleGuard>
  );
}
