"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Mail, Play, Rocket, ShieldCheck, Terminal } from "lucide-react";
import { profile } from "@/lib/profile";

export function PortfolioHero() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="portfolio-hero relative isolate overflow-hidden rounded-xl border border-cyber-green/35 bg-[#050b0e] px-5 py-5 shadow-[0_0_30px_rgba(0,255,157,0.07)] sm:px-7 lg:min-h-[235px] lg:px-9 lg:py-6"
    >
      <div className="portfolio-hero-art absolute inset-0 hidden lg:block" aria-hidden="true" />
      <div className="relative z-10 lg:max-w-[58%]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-cyber-green">
          <span className="flex items-center gap-2">
            <Terminal size={12} aria-hidden="true" />
            Welcome to my portfolio
          </span>
          <span className="flex items-center gap-1.5 text-gray-400">
            <span className="h-1.5 w-1.5 rounded-full bg-cyber-green shadow-[0_0_8px_#00ff9d]" />
            {profile.statusLine}
          </span>
        </div>

        <p className="font-mono text-[10px] tracking-wider text-gray-400">
          HELLO, I&apos;M
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold leading-tight text-white sm:text-4xl xl:text-[2.65rem]">
          {profile.name}
          <span className="ml-2 inline-block h-7 w-3 animate-pulse bg-cyber-green align-middle sm:h-8" aria-hidden="true" />
        </h1>
        <p className="mt-2 font-mono text-[11px] font-semibold leading-5 text-cyber-green sm:text-xs">
          {profile.headline}
        </p>
        <p className="mt-2 max-w-2xl text-[11px] leading-5 text-gray-300 sm:text-xs">
          {profile.bio}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 rounded-md border border-cyber-green bg-cyber-green px-3 py-2 font-mono text-[10px] font-semibold text-black shadow-[0_0_14px_rgba(0,255,157,0.18)] transition-colors hover:bg-lime-300"
          >
            <Rocket size={13} aria-hidden="true" />
            Explore my work
            <ArrowUpRight size={12} aria-hidden="true" />
          </Link>
          <Link
            href="/videos"
            className="inline-flex items-center gap-2 rounded-md border border-cyber-green/50 bg-black/50 px-3 py-2 font-mono text-[10px] text-cyber-green transition-colors hover:bg-cyber-green/10"
          >
            <Play size={12} aria-hidden="true" />
            Watch demo
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-md border border-cyber-green/50 bg-black/50 px-3 py-2 font-mono text-[10px] text-cyber-green transition-colors hover:bg-cyber-green/10"
          >
            <Mail size={12} aria-hidden="true" />
            Contact me
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/10 pt-2 font-mono text-[8px] uppercase tracking-wider text-gray-500">
          <span>
            Location <strong className="ml-1 font-normal text-gray-300">{profile.location}</strong>
          </span>
          <span className="max-w-full">
            Focus <strong className="ml-1 font-normal text-gray-300">Security · Cloud · Automation</strong>
          </span>
        </div>
      </div>

      <div className="absolute bottom-4 right-5 z-10 hidden max-w-44 items-center gap-2 rounded-md border border-cyber-green/40 bg-black/70 p-2.5 font-mono text-[9px] leading-4 text-cyber-green backdrop-blur-sm xl:flex">
        <ShieldCheck size={18} className="shrink-0" aria-hidden="true" />
        <span>{profile.footerLeft}</span>
      </div>
    </motion.section>
  );
}
