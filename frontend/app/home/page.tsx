import { CommandLine } from "@/components/Terminal/CommandLine";
import { GlassCard } from "@/components/UI/GlassCard";
import { PortfolioHero } from "@/components/Home/PortfolioHero";
import { RecentProjectsCarousel } from "@/components/Home/RecentProjectsCarousel";
import {
  AboutPreviewPanel,
  ContactPreviewPanel,
  FocusToolsPanel,
  RecentActivityPanel,
  SkillsPreviewPanel,
} from "@/components/Home/PortfolioPanels";
import { CyberSecurityStats } from "@/components/Home/CyberSecurityStats";
import { CertificatePreview } from "@/components/Certifications/CertificatePreview";
import { RecentPostsGrid } from "@/components/Home/RecentPostsGrid";
import { TerminalCarousel } from "@/components/Home/TerminalCarousel";
import { TIMELINE } from "@/lib/api";

export default function HomePage() {
  return (
    <div className="relative z-10 mx-auto w-full max-w-[1480px] px-4 py-5 sm:px-6 lg:px-7 lg:py-7">
      <PortfolioHero />

      <section className="mt-3 rounded-xl border border-cyber-green/15 bg-[#080e11]/90 p-3 sm:p-4">
        <CyberSecurityStats />
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_1fr_0.95fr]">
        <RecentProjectsCarousel />
        <SkillsPreviewPanel />
        <GlassCard
          title="Certifications"
          titleIcon="award"
          glow="cyan"
          className="h-full"
        >
          <CertificatePreview />
        </GlassCard>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <AboutPreviewPanel />
        <RecentActivityPanel />
        <ContactPreviewPanel />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <GlassCard
          title="Interactive Portfolio Terminal"
          titleIcon="terminal"
          className="min-w-0 xl:col-span-2"
        >
          <CommandLine />
        </GlassCard>
        <GlassCard title="Career Timeline" titleIcon="time">
          <div className="relative border-l border-cyber-green/30 pl-5">
            {TIMELINE.map((item) => (
              <div key={item.year} className="relative mb-4 last:mb-0">
                <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-cyber-green bg-cyber-bg" />
                <p className="font-display text-xs text-cyber-green">{item.year}</p>
                <p className="mt-1 text-xs leading-5 text-gray-400">{item.event}</p>
              </div>
            ))}
          </div>
        </GlassCard>
        <FocusToolsPanel />
      </div>

      <div className="mt-5">
        <GlassCard title="Recent Activity Terminal" titleIcon="terminal">
          <TerminalCarousel />
        </GlassCard>
      </div>

      <section className="mt-5">
        <RecentPostsGrid />
      </section>
    </div>
  );
}
