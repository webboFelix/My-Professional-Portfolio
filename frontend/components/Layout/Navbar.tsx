"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Terminal, X } from "lucide-react";
import { motion } from "framer-motion";
import { useSound } from "@/lib/hooks/useSound";
import { portfolioNavigation } from "@/lib/navigation";
import { profile } from "@/lib/profile";

export function Navbar({ onOpenTerminal }: { onOpenTerminal: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { playSound } = useSound();

  return (
    <header className="sticky top-0 z-40 border-b border-cyber-border bg-gradient-to-r from-cyber-bg/95 to-black/95 backdrop-blur-md lg:hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/home"
          onClick={() => playSound("navigate", 0.4)}
          className="flex min-w-0 items-center gap-2"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-cyber-green/40 text-cyber-green">
            <Terminal size={17} aria-hidden="true" />
          </span>
          <span className="truncate font-mono text-xs font-semibold uppercase tracking-wider text-cyber-green">
            {profile.name}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenTerminal}
            className="rounded border border-cyber-green/30 p-2 text-cyber-green hover:bg-cyber-green/10"
            aria-label="Open interactive portfolio terminal"
          >
            <Terminal size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSound("click", 0.3);
              setOpen((value) => !value);
            }}
            className="rounded border border-white/10 p-2 text-cyber-green transition-colors hover:border-cyber-green/50"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-portfolio-navigation"
          >
            {open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <motion.nav
          id="mobile-portfolio-navigation"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="max-h-[70vh] overflow-y-auto border-t border-cyber-border bg-black/90 px-3 py-3 backdrop-blur-md"
          aria-label="Portfolio navigation"
        >
          <div className="space-y-1">
            {portfolioNavigation.map((item, index) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.025 }}
                >
                  <Link
                    href={item.href}
                    onClick={() => {
                      playSound("navigate", 0.3);
                      setOpen(false);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded border px-3 py-2.5 font-mono text-xs transition-colors ${
                      active
                        ? "border-cyber-green/40 bg-cyber-green/10 text-cyber-green"
                        : "border-transparent text-gray-400 hover:border-white/10 hover:text-cyber-green"
                    }`}
                  >
                    <Icon size={15} aria-hidden="true" />
                    {item.label}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </motion.nav>
      )}
    </header>
  );
}
