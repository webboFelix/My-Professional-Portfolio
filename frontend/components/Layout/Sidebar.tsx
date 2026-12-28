"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { profile } from "@/lib/profile";
import { portfolioNavigation } from "@/lib/navigation";
import type { PortfolioHealthState, HealthState } from "@/lib/hooks/usePortfolioHealth";

function HealthLine({ label, state }: { label: string; state: HealthState }) {
  const tone =
    state === "online"
      ? "text-cyber-green"
      : state === "offline"
        ? "text-red-300"
        : "text-gray-500";

  return (
    <div className="flex items-center justify-between gap-1">
      <span>{label}</span>
      <span className={cn("capitalize", tone)}>{state}</span>
    </div>
  );
}

export function Sidebar({ health }: { health: PortfolioHealthState }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("sidebar-expanded");
    if (saved !== null) setExpanded(saved === "true");
  }, []);

  const handleToggle = () => {
    const next = !expanded;
    setExpanded(next);
    localStorage.setItem("sidebar-expanded", String(next));
  };

  return (
    <motion.aside
      initial={{ width: 144 }}
      animate={{ width: expanded ? 144 : 56 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="group sticky top-0 z-30 hidden h-screen shrink-0 self-start flex-col border-r border-cyber-green/20 bg-[#070d10]/95 backdrop-blur-sm lg:flex"
    >
      <div className="border-b border-cyber-green/15 px-3 py-4">
        {expanded ? (
          <div className="flex items-center gap-2">
            <div className="relative shrink-0 text-cyber-green">
              <Image
                src="/icon.svg"
                alt=""
                width={29}
                height={29}
                className="h-[29px] w-[29px]"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-mono text-[10px] font-bold uppercase text-cyber-green">
                {profile.name}
              </p>
              <p className="font-mono text-[8px] leading-3 text-gray-500">
                Cybersecurity Portfolio
              </p>
            </div>
          </div>
        ) : (
          <div
            className="flex justify-center"
            role="img"
            aria-label={`${profile.name} logo`}
          >
            <Image src="/icon.svg" alt="" width={26} height={26} />
          </div>
        )}
      </div>

      <nav
        aria-label="Portfolio navigation"
        className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3"
      >
        {portfolioNavigation.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded border border-transparent px-2 py-2 font-mono text-[10px] transition-colors",
                expanded ? "w-full" : "w-10 justify-center",
                active
                  ? "border-l-2 border-l-cyber-green bg-cyber-green/10 font-semibold text-cyber-green"
                  : "text-gray-400 hover:border-white/5 hover:bg-white/5 hover:text-cyber-green",
              )}
              title={!expanded ? item.label : undefined}
            >
              <Icon size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              {expanded && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-cyber-green/15 px-3 py-3 font-mono text-[8px] text-gray-500">
        {expanded ? (
          <>
            <p className="mb-1.5 flex items-center justify-between gap-1 text-[9px] uppercase tracking-wide text-gray-300">
              System status
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  health.api === "online" && health.database === "online"
                    ? "bg-cyber-green"
                    : health.api === "offline" || health.database === "offline"
                      ? "bg-red-400"
                      : "bg-gray-500",
                )}
              />
            </p>
            <div className="space-y-1">
              <div className="flex justify-between gap-1">
                <span>Frontend</span><span className="text-cyber-green">Online</span>
              </div>
              <HealthLine label="API" state={health.api} />
              <HealthLine label="Database" state={health.database} />
            </div>
            <p className="mt-1.5 truncate text-gray-600">NODE: {profile.handle}</p>
            <div className="mt-2 flex items-center gap-2 border-t border-cyber-green/10 pt-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cyber-green/30 bg-cyber-green/10 text-cyber-green">
                <Shield size={14} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[9px] text-gray-200">{profile.name}</p>
                <p className="truncate text-[8px] text-gray-600">Public portfolio</p>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-cyber-green" title={`API ${health.api}; database ${health.database}`}>
            ●
          </div>
        )}
      </div>

      <motion.button
        type="button"
        onClick={handleToggle}
        className="absolute -right-3 top-6 z-50 rounded-full bg-cyber-green/80 p-1.5 text-black opacity-0 transition-colors hover:bg-cyber-green group-hover:opacity-100 focus:opacity-100"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        title={expanded ? "Collapse sidebar" : "Expand sidebar"}
        aria-label={expanded ? "Collapse navigation" : "Expand navigation"}
      >
        <motion.span
          animate={{ rotate: expanded ? 0 : 180 }}
          transition={{ duration: 0.3 }}
          className="inline-block"
          aria-hidden="true"
        >
          ◀
        </motion.span>
      </motion.button>
    </motion.aside>
  );
}
