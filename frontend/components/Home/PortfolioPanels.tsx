"use client";

import Link from "next/link";
import {
  Activity,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Cloud,
  Code2,
  GitBranch,
  Globe2,
  Handshake,
  Mail,
  Network,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { GlassCard } from "@/components/UI/GlassCard";
import { RelativeTime } from "@/components/UI/RelativeTime";
import { Skeleton } from "@/components/UI/Skeleton";
import { usePosts } from "@/lib/hooks/usePosts";
import { aboutBullets, focusAreas, profile, skillGroups, tools } from "@/lib/profile";
import { TechnologyIcon } from "@/components/icons/TechnologyIcon";
import { truncateToWords } from "@/lib/utils/textTruncate";

const skillIcons: Record<string, LucideIcon> = {
  "Offensive Security": ShieldCheck,
  "SOC & Threat Analysis": Activity,
  "Web Security": Globe2,
  "Network Security": Network,
  "Cloud Security": Cloud,
  Automation: Terminal,
};

export function SkillsPreviewPanel() {
  return (
    <GlassCard title="Skills & Expertise" glow="cyan" titleIcon="code" className="h-full">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {skillGroups.map((group) => {
          const Icon = skillIcons[group.title] ?? Code2;
          return (
            <div
              key={group.title}
              className="flex min-h-[5.5rem] flex-col items-center justify-center rounded-md border border-cyber-green/20 bg-black/35 px-2 py-2 text-center transition-colors hover:border-cyber-green/50 hover:bg-cyber-green/5"
              title={group.skills.join(", ")}
            >
              <Icon size={20} className="mb-1.5 text-cyber-cyan" aria-hidden="true" />
              <h3 className="font-mono text-[9px] font-semibold leading-4 text-gray-200">
                {group.title}
              </h3>
              <p className="mt-1 line-clamp-1 text-[8px] text-gray-500">
                {group.skills.slice(0, 2).join(" · ")}
              </p>
            </div>
          );
        })}
      </div>
      <Link
        href="/about"
        className="mt-3 inline-flex items-center gap-1 font-mono text-[9px] text-cyber-cyan hover:text-cyber-green"
      >
        View all skills <span aria-hidden="true">→</span>
      </Link>
    </GlassCard>
  );
}

export function AboutPreviewPanel() {
  const initials = profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");

  return (
    <GlassCard title="About Me" titleIcon="profile" className="h-full">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-cyber-cyan/50 bg-cyber-cyan/10 font-display text-sm text-cyber-cyan">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] leading-5 text-gray-300">
            {truncateToWords(profile.bio, 28)}
          </p>
          <ul className="mt-2 space-y-1.5">
            {aboutBullets.slice(0, 3).map((item) => (
              <li key={item} className="flex items-start gap-1.5 text-[9px] leading-4 text-gray-500">
                <CheckCircle2 size={11} className="mt-0.5 shrink-0 text-cyber-green" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <Link
            href="/about"
            className="mt-2 inline-flex font-mono text-[9px] text-cyber-cyan hover:text-cyber-green"
          >
            Learn more →
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}

export function RecentActivityPanel() {
  const { posts, loading, error } = usePosts();
  const hasError = Boolean(error);

  return (
    <GlassCard title="Latest Activity" titleIcon="activity" glow="cyan" className="h-full">
      {loading ? (
        <div role="status" aria-label="Loading recent activity" className="space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex gap-2 border-b border-white/5 pb-2">
              <Skeleton className="mt-1 h-2 w-2 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2 w-1/2" />
              </div>
            </div>
          ))}
          <span className="sr-only">Loading published posts…</span>
        </div>
      ) : hasError ? (
        <p role="alert" className="text-xs text-red-300">
          Recent activity is temporarily unavailable. Please try again shortly.
        </p>
      ) : posts.length ? (
        <ul className="space-y-2">
          {posts.slice(0, 4).map((post) => (
            <li key={post.id} className="flex gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyber-green shadow-[0_0_6px_#00ff9d]" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <Link
                    href={`/posts/${encodeURIComponent(post.slug)}`}
                    className="line-clamp-1 font-mono text-[10px] text-gray-200 transition-colors hover:text-cyber-green"
                  >
                    {post.title}
                  </Link>
                  <span className="inline-flex items-center gap-1 font-mono text-[8px] text-gray-600">
                    <CalendarDays size={10} aria-hidden="true" />
                    <RelativeTime date={post.publishedAt} />
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[8px] text-gray-500">
                  {post.tags?.slice(0, 2).join(" · ") || "Publication"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-gray-500">No published posts are available yet.</p>
      )}
      <Link
        href="/posts"
        className="mt-3 inline-flex items-center gap-1 font-mono text-[9px] text-cyber-cyan hover:text-cyber-green"
      >
        View all <span aria-hidden="true">→</span>
      </Link>
    </GlassCard>
  );
}

export function ContactPreviewPanel() {
  return (
    <GlassCard title="Let's Work Together" titleIcon="contact" glow="cyan" className="h-full">
      <div className="flex items-start gap-3">
        <Handshake size={33} className="shrink-0 text-cyber-cyan" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[10px] leading-5 text-gray-400">
            Open to professional conversations, security projects, and collaboration.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 rounded border border-cyber-green/40 bg-cyber-green/10 px-2.5 py-1.5 font-mono text-[9px] text-cyber-green hover:bg-cyber-green/20"
            >
              <Mail size={12} aria-hidden="true" />
              Contact me
            </a>
            <a
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open GitHub profile"
              className="rounded border border-white/10 p-1.5 text-gray-400 hover:border-cyber-green/40 hover:text-cyber-green"
            >
              <GitBranch size={14} aria-hidden="true" />
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open LinkedIn profile"
              className="rounded border border-white/10 p-1.5 text-gray-400 hover:border-cyber-green/40 hover:text-cyber-green"
            >
              <Briefcase size={14} aria-hidden="true" />
            </a>
          </div>
          <p className="mt-2 font-mono text-[8px] text-gray-600">{profile.location}</p>
        </div>
      </div>
    </GlassCard>
  );
}

export function FocusToolsPanel() {
  return (
    <GlassCard title="Focus & Tools" titleIcon="terminal" className="h-full">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 font-mono text-[9px] uppercase tracking-wider text-cyber-green">
            Focus areas
          </h3>
          <ul className="space-y-1.5">
            {focusAreas.map((area) => (
              <li key={area.label} className="flex items-center gap-2 text-[9px] text-gray-400">
                <TechnologyIcon name={area.icon} size={13} />
                {area.label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 font-mono text-[9px] uppercase tracking-wider text-cyber-cyan">
            Tools
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {tools.map((tool) => (
              <span key={tool} className="inline-flex items-center gap-1 rounded border border-white/10 px-1.5 py-1 font-mono text-[8px] text-gray-400">
                <TechnologyIcon name={tool} size={11} />
                {tool}
              </span>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
