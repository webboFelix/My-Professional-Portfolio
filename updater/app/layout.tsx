import type { Metadata } from "next";
import "./globals.css";
import "highlight.js/styles/github-dark.css";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { StatsProvider } from "@/components/providers/StatsProvider";
import { AppShell } from "@/components/ui/AppShell";

export const metadata: Metadata = {
  title: "Portfolio Admin",
  description: "Manage portfolio posts, labs, projects, videos, and certifications",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <ToastProvider>
          <StatsProvider>
            <AppShell>{children}</AppShell>
          </StatsProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
