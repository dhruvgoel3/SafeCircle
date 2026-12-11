"use client";

import { createContext, ReactNode, useContext } from "react";
import { useAuth } from "./auth";
import { useAllActions, useAllCases } from "./data";
import type { ActionDoc, CaseDoc } from "./types";

interface LeadData {
  cases: CaseDoc[];
  actions: ActionDoc[];
  loading: boolean;
  error: string | null;
}

const Ctx = createContext<LeadData>({ cases: [], actions: [], loading: true, error: null });

/** One live subscription for the whole Circle Lead workspace. */
export function LeadDataProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { items: cases, loading, error } = useAllCases(!!profile);
  const { items: actions } = useAllActions(!!profile);
  return <Ctx.Provider value={{ cases, actions, loading, error }}>{children}</Ctx.Provider>;
}

export const useLeadData = () => useContext(Ctx);
