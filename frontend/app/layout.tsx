import type { Metadata } from "next";
import { JetBrains_Mono, Orbitron } from "next/font/google";
import "@/styles/globals.css";
import "@/styles/cyber-theme.css";
import { AppShell } from "@/components/Layout/AppShell";
import { ReduxProvider } from "@/components/providers/ReduxProvider";
import { CyberSpiderCursor } from "@/components/Effects/CyberSpiderCursor";
import { site } from "@/lib/site";
import { getSiteOrigin } from "@/lib/contentMetadata";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
});

export const metadata: Metadata = {
  metadataBase: getSiteOrigin(),
  title: `${site.name} | ${site.title}`,
  description: site.tagline,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Portfolio",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jetbrains.variable} ${orbitron.variable}`}>
      <body className="font-mono overflow-x-hidden">
        <ReduxProvider>
          <AppShell>{children}</AppShell>
          <CyberSpiderCursor />
        </ReduxProvider>
      </body>
    </html>
  );
}
