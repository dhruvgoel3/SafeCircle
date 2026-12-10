"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, homeFor } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { Spinner } from "./ui";

export default function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user || !profile) {
      router.replace(role === "student" ? "/" : "/staff");
    } else if (profile.role !== role) {
      router.replace(homeFor(profile.role));
    }
  }, [loading, user, profile, role, router]);

  if (loading || !profile || profile.role !== role) return <Spinner />;
  return <>{children}</>;
}
