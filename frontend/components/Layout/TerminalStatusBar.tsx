"use client";

import { useEffect, useState } from "react";
import { Wifi, type LucideIcon } from "lucide-react";
import { profile } from "@/lib/profile";
import type { PortfolioHealthState, HealthState } from "@/lib/hooks/usePortfolioHealth";

export function TerminalStatusBar({
  health,
  onOpenTerminal,
}: {
  health: PortfolioHealthState;
  onOpenTerminal: () => void;
}) {
  const [time, setTime] = useState<{ display: string; iso: string } | null>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      setTime({ display: formatter.format(now), iso: now.toISOString() });
    };

    updateTime();
    const timer = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const apiIsOnline = health.api === "online";
  const locationLabel = profile.location.toLowerCase().includes("kenya")
    ? "Kenya (EAT)"
    : profile.location;
  const StatusIcon: LucideIcon = Wifi;
  const statusTone = (state: HealthState) =>
    state === "online"
      ? "text-cyber-green"
      : state === "offline"
        ? "text-red-300"
        : "text-gray-500";

  return (
    <div className="terminal-status-bar hidden lg:flex">
      <button
        type="button"
        onClick={onOpenTerminal}
        className="flex min-w-0 items-center gap-2 rounded px-2 py-1 font-mono text-xs text-cyber-green transition-colors hover:bg-cyber-green/10 focus-visible:outline focus-visible:outline-1 focus-visible:outline-cyber-green"
        aria-label="Open interactive portfolio terminal"
      >
        <span>webbo@portfolio:~$</span>
        <span className="portfolio-terminal-cursor h-3" aria-hidden="true" />
      </button>
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 font-mono text-[9px] uppercase tracking-wider">
        <span className={statusTone(health.api)} aria-live="polite">
          <span aria-hidden="true">●</span> {apiIsOnline ? "Live" : health.api}
        </span>
        <StatusIcon
          size={14}
          className={statusTone(health.api)}
          aria-label={apiIsOnline ? "API connection online" : "API connection unavailable"}
        />
        <span className="text-gray-400">{locationLabel}</span>
        <time className="min-w-[11rem] text-right text-gray-300" dateTime={time?.iso}>
          {time?.display ?? "Checking local time…"}
        </time>
      </div>
    </div>
  );
}
