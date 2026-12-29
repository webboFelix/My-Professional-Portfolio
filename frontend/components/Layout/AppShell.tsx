"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { GridBackground } from "@/components/UI/GridBackground";
import { CyberFrame } from "@/components/Layout/CyberFrame";
import { AccessGuard } from "@/components/Layout/AccessGuard";
import { Sidebar } from "@/components/Layout/Sidebar";
import { Navbar } from "@/components/Layout/Navbar";
import { Footer } from "@/components/Layout/Footer";
import { TerminalStatusBar } from "@/components/Layout/TerminalStatusBar";
import { PwaManager } from "@/components/PWA/PwaManager";
import { CommandLine } from "@/components/Terminal/CommandLine";
import { usePortfolioHealth } from "@/lib/hooks/usePortfolioHealth";
import { KnowledgeStatusProvider } from "@/components/Cheatsheets/KnowledgeStatusContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [terminalOpen, setTerminalOpen] = useState(false);
  const health = usePortfolioHealth();
  const pathname = usePathname();

  useEffect(() => {
    if (!terminalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTerminalOpen(false);
    };
    const focusTimer = window.setTimeout(
      () => document.getElementById("portfolio-terminal-input")?.focus(),
      0,
    );
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [terminalOpen]);

  if (pathname === "/" || pathname === "/gate") {
    return <>{children}</>;
  }

  if (pathname === "/cheatsheets" || pathname.startsWith("/cheatsheets/")) {
    return (
      <>
        <GridBackground />
        <CyberFrame>
          <AccessGuard>
            <KnowledgeStatusProvider value={health}>
              <main className="relative z-10 min-h-screen overflow-x-hidden">
                {children}
              </main>
            </KnowledgeStatusProvider>
          </AccessGuard>
        </CyberFrame>
      </>
    );
  }

  return (
    <>
      <GridBackground />
      <CyberFrame>
        <AccessGuard>
          <div className="relative z-10 flex min-h-screen flex-col overflow-x-hidden">
            <div className="flex flex-1 overflow-x-hidden">
              <Sidebar health={health} />
              <div className="flex flex-1 flex-col overflow-x-hidden">
                <TerminalStatusBar
                  health={health}
                  onOpenTerminal={() => setTerminalOpen(true)}
                />
                <Navbar onOpenTerminal={() => setTerminalOpen(true)} />
                <main className="flex-1 overflow-x-hidden">{children}</main>
              </div>
            </div>
            <Footer />
            <PwaManager />
          </div>
          {terminalOpen && (
            <div
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label="Interactive portfolio terminal"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setTerminalOpen(false);
              }}
            >
              <div className="relative w-full max-w-5xl">
                <button
                  type="button"
                  onClick={() => setTerminalOpen(false)}
                  className="mb-2 ml-auto flex items-center gap-2 rounded border border-white/15 bg-black/70 px-3 py-1.5 font-mono text-xs text-gray-300 hover:border-cyber-green/50 hover:text-cyber-green"
                  aria-label="Close terminal dialog"
                >
                  Close <X size={14} aria-hidden="true" />
                </button>
                <CommandLine />
              </div>
            </div>
          )}
        </AccessGuard>
      </CyberFrame>
    </>
  );
}
