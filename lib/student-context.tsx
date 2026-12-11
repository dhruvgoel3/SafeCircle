"use client";

import { createContext, ReactNode, useContext } from "react";
import { useAuth } from "./auth";
import { InboxEntry, useInbox, useMyCases } from "./data";
import { toDate } from "./helpers";
import type { CaseDoc } from "./types";

interface StudentData {
  cases: CaseDoc[];
  loading: boolean;
  inbox: InboxEntry[];
  unread: number;
}

const Ctx = createContext<StudentData>({ cases: [], loading: true, inbox: [], unread: 0 });

/** One live subscription for the whole student dashboard: cases + messages. */
export function StudentDataProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { items, loading } = useMyCases(profile?.uid);
  const cases = [...items].sort((a, b) => (toDate(b.updatedAt)?.getTime() ?? 0) - (toDate(a.updatedAt)?.getTime() ?? 0));
  const { entries, totalUnread } = useInbox(
    cases.map((c) => c.id),
    "student"
  );
  return <Ctx.Provider value={{ cases, loading, inbox: entries, unread: totalUnread }}>{children}</Ctx.Provider>;
}

export const useStudentData = () => useContext(Ctx);
