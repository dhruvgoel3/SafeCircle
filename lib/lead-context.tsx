"use client";

import { createContext, ReactNode, useContext } from "react";
import { useAuth } from "./auth";
import { humanReasons, useAllActions, useAllCases } from "./data";
import { toDate } from "./helpers";
import type { ActionDoc, CaseDoc } from "./types";

interface LeadData {
  cases: CaseDoc[];
  actions: ActionDoc[];
  loading: boolean;
  error: string | null;
}

const Ctx = createContext<LeadData>({ cases: [], actions: [], loading: true, error: null });

/** One live subscription for the whole wellbeing-lead workspace. */
export function LeadDataProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { items: cases, loading, error } = useAllCases(!!profile);
  const { items: actions } = useAllActions(!!profile);
  return <Ctx.Provider value={{ cases, actions, loading, error }}>{children}</Ctx.Provider>;
}

export const useLeadData = () => useContext(Ctx);

/** Cases that need a person, most serious first. */
export function useHumanQueue() {
  const { cases, actions } = useLeadData();
  return cases
    .map((c) => ({ c, reasons: humanReasons(c, actions) }))
    .filter((x) => x.reasons.length > 0)
    .sort(
      (a, b) =>
        Number(b.reasons.includes("High risk")) - Number(a.reasons.includes("High risk")) ||
        Number(!!a.c.leadUid) - Number(!!b.c.leadUid) ||
        b.reasons.length - a.reasons.length ||
        (toDate(a.c.createdAt)?.getTime() ?? 0) - (toDate(b.c.createdAt)?.getTime() ?? 0)
    );
}
