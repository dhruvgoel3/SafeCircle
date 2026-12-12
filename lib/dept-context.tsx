"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import { CaseProgress, Notice, sweepReminders, useDeptActions, useDeptProgress, useNotices } from "./data";
import { useAuth } from "./auth";
import type { ActionDoc } from "./types";

interface Ctx { tasks: ActionDoc[]; progress: CaseProgress[]; notices: Notice[]; loading: boolean }
const C = createContext<Ctx>({ tasks: [], progress: [], notices: [], loading: true });

/** One live subscription per department workspace: its tasks, shared case progress and inbox. */
export function DeptDataProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const { items, loading } = useDeptActions(profile?.department);
  const { items: progress } = useDeptProgress(profile?.department);
  const { items: notices } = useNotices(profile?.department);
  const tasks = items.filter((a) => a.status !== "suggested" && a.status !== "cancelled");
  const swept = useRef(false);
  useEffect(() => {
    if (loading || swept.current) return;
    swept.current = true;
    sweepReminders(progress, tasks);
  }, [loading, progress.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <C.Provider value={{ tasks, progress, notices, loading }}>{children}</C.Provider>;
}

export const useDeptData = () => useContext(C);
