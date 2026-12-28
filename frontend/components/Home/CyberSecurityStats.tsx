"use client";

import { useEffect, useState } from "react";
import { Cyber3DStats } from "@/components/Effects/Cyber3DStats";
import { getPortfolioStats, type PortfolioStats } from "@/lib/portfolio";
import {
  Award,
  FileText,
  FlaskConical,
  FolderKanban,
  Video,
} from "lucide-react";

export function CyberSecurityStats() {
  const [stats, setStats] = useState<PortfolioStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPortfolioStats()
      .then((result) => {
        if (active) setStats(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load portfolio statistics.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-cyber-green">
            Live portfolio overview
          </h2>
          <p className="mt-1 font-mono text-[9px] text-gray-600">
            Counts reflect published public records
          </p>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-widest text-gray-600">
          Source: portfolio API
        </span>
      </div>
      {error ? (
        <p role="alert" className="font-mono text-xs text-red-300">{error}</p>
      ) : stats ? (
        <Cyber3DStats
          stats={[
            { label: "Projects", value: stats.projects, icon: <FolderKanban />, variant: "green" },
            { label: "Security Labs", value: stats.labs, icon: <FlaskConical />, variant: "cyan" },
            { label: "Certifications", value: stats.certifications, icon: <Award />, variant: "amber" },
            { label: "Published Posts", value: stats.posts, icon: <FileText />, variant: "green" },
            { label: "Videos", value: stats.videos, icon: <Video />, variant: "cyan" },
          ]}
        />
      ) : (
        <p className="font-mono text-xs text-gray-500">Loading verified portfolio counts…</p>
      )}
    </div>
  );
}
