"use client";

import { createContext, useContext } from "react";
import type { PortfolioHealthState } from "@/lib/hooks/usePortfolioHealth";

const KnowledgeStatusContext = createContext<PortfolioHealthState>({
  api: "checking",
  database: "checking",
});

export const KnowledgeStatusProvider = KnowledgeStatusContext.Provider;

export function useKnowledgeStatus() {
  return useContext(KnowledgeStatusContext);
}
