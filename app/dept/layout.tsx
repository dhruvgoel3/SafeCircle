"use client";

import { ListChecks } from "lucide-react";
import RoleGuard from "@/components/RoleGuard";
import StaffShell from "@/components/StaffShell";

export default function DeptLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard role="dept">
      <StaffShell nav={[{ href: "/dept", label: "Action cards", icon: ListChecks }]}>{children}</StaffShell>
    </RoleGuard>
  );
}
