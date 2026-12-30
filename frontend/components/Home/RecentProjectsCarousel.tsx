"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  GitBranch,
  Pause,
  Play,
} from "lucide-react";
import { GlassCard } from "@/components/UI/GlassCard";
import { Skeleton } from "@/components/UI/Skeleton";
import { TechnologyIcon } from "@/components/icons/TechnologyIcon";
import { useProjects } from "@/lib/hooks/useProjects";
import { truncateToWords } from "@/lib/utils/textTruncate";

function dateValue(value: string) {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export function RecentProjectsCarousel() {
  const { projects, loading, error } = useProjects();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(1);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const hasError = Boolean(error);

  const recentProjects = useMemo(
    () =>
      [...projects].sort(
        (first, second) =>
          dateValue(second.createdAt) - dateValue(first.createdAt),
      ),
    [projects],
  );
  const lastStart = Math.max(0, recentProjects.length - visibleCount);

  useEffect(() => {
    const updateVisibleCount = () => {
      setVisibleCount(
        window.innerWidth >= 1280 ? 3 : window.innerWidth >= 768 ? 2 : 1,
      );
    };
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const updateMotionPreference = () =>
      setReducedMotion(motionPreference.matches);

    updateVisibleCount();
    updateMotionPreference();
    window.addEventListener("resize", updateVisibleCount);
    motionPreference.addEventListener("change", updateMotionPreference);
    return () => {
      window.removeEventListener("resize", updateVisibleCount);
      motionPreference.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  useEffect(() => {
    setCurrentIndex((index) => Math.min(index, lastStart));
  }, [lastStart]);

  const move = useCallback(
    (direction: 1 | -1) => {
      setCurrentIndex((index) => {
        if (lastStart === 0) return 0;
        if (direction > 0) return index >= lastStart ? 0 : index + 1;
        return index <= 0 ? lastStart : index - 1;
      });
    },
    [lastStart],
  );

  useEffect(() => {
    if (
      paused ||
      hovered ||
      reducedMotion ||
      recentProjects.length <= visibleCount
    ) {
      return;
    }

    const timer = window.setInterval(() => move(1), 5_000);
    return () => window.clearInterval(timer);
  }, [hovered, move, paused, recentProjects.length, reducedMotion, visibleCount]);

  const visibleProjects = recentProjects.length
    ? Array.from(
        { length: Math.min(visibleCount, recentProjects.length) },
        (_, offset) => recentProjects[(currentIndex + offset) % recentProjects.length],
      )
    : [];
  const progressCount = Math.max(1, lastStart + 1);

  return (
    <GlassCard
      title="Recent Projects"
      titleIcon="projects"
      className="h-full"
    >
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Recent projects"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {loading ? (
          <div
            role="status"
            aria-label="Loading projects"
            className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 3 }, (_, index) => (
              <article
                key={index}
                className="overflow-hidden rounded-md border border-cyber-green/20 bg-[#050b0e]"
              >
                <Skeleton className="h-24 rounded-none" />
                <div className="space-y-2 p-3">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-2 w-2/3" />
                </div>
              </article>
            ))}
            <span className="sr-only">Loading public projects…</span>
          </div>
        ) : hasError ? (
          <p role="alert" className="py-8 text-center text-xs text-red-300">
            Projects are temporarily unavailable. Please try again shortly.
          </p>
        ) : recentProjects.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {visibleProjects.map((project) => (
                <motion.article
                  key={project.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.25 }}
                  className="group min-w-0 overflow-hidden rounded-md border border-cyber-green/25 bg-[#050b0e] transition-colors hover:border-cyber-green/60"
                >
                  <Link
                    href={`/projects/${encodeURIComponent(project.id)}`}
                    className="block"
                    aria-label={`View project ${project.title}`}
                  >
                    <div className="relative h-24 overflow-hidden border-b border-cyber-green/20 bg-gradient-to-br from-cyan-950 via-[#07131a] to-black">
                      {project.coverImage ? (
                        <img
                          src={project.coverImage}
                          alt=""
                          className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-cyber-cyan/70">
                          <Code2 size={30} strokeWidth={1.4} aria-hidden="true" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/10" />
                      <span className="absolute bottom-2 left-2 rounded border border-cyber-green/40 bg-black/70 px-1.5 py-0.5 font-mono text-[8px] uppercase text-cyber-green">
                        {project.category || "Project"}
                      </span>
                      {project.featured && (
                        <span className="absolute right-2 top-2 rounded bg-cyber-amber px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase text-black">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 font-mono text-xs font-semibold text-gray-100 group-hover:text-cyber-green">
                          {project.title}
                        </h3>
                        <ArrowUpRight
                          size={13}
                          className="shrink-0 text-cyber-green"
                          aria-hidden="true"
                        />
                      </div>
                      {project.description && (
                        <p className="mt-1.5 line-clamp-2 min-h-8 text-[9px] leading-4 text-gray-500">
                          {truncateToWords(project.description, 18)}
                        </p>
                      )}
                    </div>
                  </Link>
                  <div className="flex items-center justify-between gap-2 border-t border-white/5 px-3 py-2">
                    <div className="flex min-w-0 flex-wrap gap-1">
                      {project.techStack?.slice(0, 2).map((technology) => (
                        <span
                          key={technology}
                          className="inline-flex items-center gap-1 rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8px] text-gray-500"
                        >
                          <TechnologyIcon name={technology} size={10} />
                          {technology}
                        </span>
                      ))}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`GitHub repository for ${project.title}`}
                          className="text-gray-500 transition-colors hover:text-cyber-green"
                        >
                          <GitBranch size={13} aria-hidden="true" />
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Live deployment for ${project.title}`}
                          className="text-gray-500 transition-colors hover:text-cyber-green"
                        >
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <p className="py-8 text-center text-xs text-gray-500">
            No public projects are available yet.
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => move(-1)}
              disabled={progressCount <= 1}
              className="rounded border border-white/10 p-1.5 text-gray-400 transition-colors hover:border-cyber-green/40 hover:text-cyber-green disabled:opacity-40"
              aria-label="Previous projects"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              disabled={progressCount <= 1}
              className="rounded border border-white/10 p-1.5 text-gray-400 transition-colors hover:border-cyber-green/40 hover:text-cyber-green disabled:opacity-40"
              aria-label="Next projects"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              disabled={reducedMotion || progressCount <= 1}
              className="rounded border border-white/10 p-1.5 text-gray-400 transition-colors hover:border-cyber-green/40 hover:text-cyber-green disabled:opacity-40"
              aria-label={paused ? "Resume project autoplay" : "Pause project autoplay"}
              title={reducedMotion ? "Autoplay disabled by reduced-motion preference" : undefined}
            >
              {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5" aria-label="Carousel position">
            {Array.from({ length: progressCount }, (_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setCurrentIndex(index)}
                className={`h-1.5 rounded-full transition-all ${
                  currentIndex === index
                    ? "w-5 bg-cyber-green"
                    : "w-1.5 bg-gray-600 hover:bg-cyber-green/60"
                }`}
                aria-label={`Show project group ${index + 1}`}
                aria-current={currentIndex === index ? "true" : undefined}
              />
            ))}
          </div>

          <Link
            href="/projects"
            className="inline-flex shrink-0 items-center gap-1 font-mono text-[9px] text-cyber-cyan transition-colors hover:text-cyber-green"
          >
            View all <ArrowUpRight size={11} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
