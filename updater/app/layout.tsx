import type { Metadata, Viewport } from "next";
import "./globals.css";
import "highlight.js/styles/github-dark.css";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { StatsProvider } from "@/components/providers/StatsProvider";
import { AppShell } from "@/components/ui/AppShell";

export const metadata: Metadata = {
  title: "Portfolio Admin",
  description: "Manage portfolio posts, labs, projects, videos, and certifications",
  applicationName: "Portfolio Admin",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Portfolio Admin",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#07111f",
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
