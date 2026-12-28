"use client";

import { useEffect, useState } from "react";
import { Cyber3DStats } from "@/components/Effects/Cyber3DStats";
import { Skeleton } from "@/components/UI/Skeleton";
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
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    getPortfolioStats()
      .then((result) => {
        if (active) setStats(result);
      })
      .catch(() => {
        if (active) setHasError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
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
      {hasError ? (
        <p role="alert" className="font-mono text-xs text-red-300">
          Portfolio insights are temporarily unavailable. Please try again shortly.
        </p>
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
      ) : loading ? (
        <div
          role="status"
          aria-label="Loading portfolio statistics"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="rounded-lg border border-cyber-green/20 bg-black/50 p-3"
            >
              <Skeleton className="h-2 w-2/3" />
              <Skeleton className="mt-3 h-7 w-1/3" />
            </div>
          ))}
          <span className="sr-only">Loading verified portfolio counts…</span>
        </div>
      ) : (
        <p className="font-mono text-xs text-gray-500">
          Portfolio statistics are not available right now.
        </p>
      )}
    </div>
  );
}
