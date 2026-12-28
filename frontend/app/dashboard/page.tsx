"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { Lab } from "@/lib/api";
import { StatsPanel } from "./components/StatsPanel";
import { ActivityFeed } from "./components/ActivityFeed";
import { SkillRadar } from "./components/SkillRadar";
import { SystemStatus } from "./components/SystemStatus";
import { AdvancedThreatMap } from "./components/AdvancedThreatMap";
import { AttackTimeline } from "./components/AttackTimeline";
import { RegionalThreatChart } from "./components/RegionalThreatChart";
import { ThreatLevel } from "./components/ThreatLevel";
import { Matrix3D } from "@/components/Effects/Matrix3D";

export default function DashboardPage() {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [labsStatus, setLabsStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let cancelled = false;

    const loadLabs = async () => {
      try {
        const response = await api.get<Lab[]>("/api/labs");
        if (!Array.isArray(response.data)) {
          throw new Error("The labs API returned an invalid response.");
        }

        if (!cancelled) {
          setLabs(response.data);
          setLabsStatus("ready");
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load dashboard labs.", error);
          setLabsStatus("error");
        }
      }
    };

    void loadLabs();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-screen">
      <Matrix3D />
      <div className="relative z-10 space-y-6 p-4 lg:p-8">
        <header>
          <p className="font-mono text-xs text-cyber-cyan">SOC CONSOLE v2.0</p>
          <h1 className="font-display text-3xl text-white">
            Security Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Live overview — skills, labs, threats, system health
          </p>
        </header>

        <StatsPanel />

        {/* Main threat visualization */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AdvancedThreatMap />
          </div>
          <div>
            <ThreatLevel />
          </div>
        </div>

        {/* Charts and analytics */}
        <div className="grid gap-6 lg:grid-cols-2">
          <AttackTimeline />
          <RegionalThreatChart />
        </div>

        {/* Skills and additional info */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <SkillRadar />
          </div>
          <div className="space-y-6">
            <SystemStatus />
          </div>
        </div>

        {/* Activity feed */}
        <div>
          <ActivityFeed labs={labs} status={labsStatus} />
        </div>
      </div>
    </div>
  );
}
