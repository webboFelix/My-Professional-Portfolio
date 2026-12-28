"use client";

import { useEffect, useState } from "react";
import { getPortfolioHealth } from "@/lib/portfolio";

export type HealthState = "checking" | "online" | "offline";

export interface PortfolioHealthState {
  api: HealthState;
  database: HealthState;
}

export function usePortfolioHealth(): PortfolioHealthState {
  const [health, setHealth] = useState<PortfolioHealthState>({
    api: "checking",
    database: "checking",
  });

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;

    const check = async () => {
      controller?.abort();
      const requestController = new AbortController();
      controller = requestController;
      try {
        const result = await getPortfolioHealth(requestController.signal);
        if (!active) return;
        setHealth({
          api: result.status === "ok" ? "online" : "offline",
          database: result.database === "connected" ? "online" : "offline",
        });
      } catch {
        if (!active || requestController.signal.aborted) return;
        setHealth({ api: "offline", database: "offline" });
      }
    };

    void check();
    const timer = window.setInterval(() => void check(), 30_000);
    return () => {
      active = false;
      controller?.abort();
      window.clearInterval(timer);
    };
  }, []);

  return health;
}
