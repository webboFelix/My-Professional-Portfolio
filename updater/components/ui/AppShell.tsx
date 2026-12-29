"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/ui/Sidebar";
import { TopBar } from "@/components/ui/TopBar";
import { AppBackground } from "@/components/ui/AppBackground";
import { PwaManager } from "@/components/PwaManager";
import { usePathname } from "next/navigation";
import { StatsProvider } from "@/components/providers/StatsProvider";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (pathname === "/login") return <>{children}</>;

  return (
    <StatsProvider>
      <div className="relative min-h-screen text-gray-100">
        <AppBackground />
        <PwaManager />
        <Sidebar
          open={sidebarOpen}
          collapsed={sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapsed={() => setSidebarCollapsed((value) => !value)}
        />
        <div
          className={`app-main transition-[padding] duration-300 ${
            sidebarCollapsed ? "lg:pl-[78px]" : "lg:pl-40"
          }`}
        >
          <main className="min-h-screen px-4 pb-10 sm:px-6 lg:px-5">
            <TopBar
              onMenuClick={() => setSidebarOpen(true)}
              onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
              sidebarCollapsed={sidebarCollapsed}
            />
            <div className="app-content animate-fade-in">{children}</div>
          </main>
        </div>
      </div>
    </StatsProvider>
  );
}
