"use client";

import { useEffect, useRef } from "react";
import { autoClose, syncProgress } from "./data";
import type { ActionDoc, CaseDoc } from "./types";

/** Keeps the departments' shared progress in step with the tasks, and closes finished stories. */
export function useAutoSync(cases: CaseDoc[], actions: ActionDoc[], ready: boolean) {
  const last = useRef("");
  useEffect(() => {
    if (!ready) return;
    const sig = cases.map((c) => c.id + c.status).join() + "|" + actions.map((a) => a.id + a.status + (a.acceptedAt ? 1 : 0)).join();
    if (sig === last.current) return;
    last.current = sig;
    const t = setTimeout(async () => {
      await autoClose(cases, actions);
      for (const c of cases) if (c.planStatus === "confirmed") await syncProgress(c, actions).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [cases, actions, ready]);
}
