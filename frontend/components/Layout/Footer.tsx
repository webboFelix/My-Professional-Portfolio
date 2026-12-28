"use client";

import Link from "next/link";
import { Briefcase, GitBranch, Mail, ShieldCheck } from "lucide-react";
import { profile } from "@/lib/profile";

export function Footer() {
  const currentYear = new Date().getFullYear();

  const legalLinks = [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Sitemap", href: "/sitemap" },
  ];

  return (
    <footer className="border-t border-cyber-green/20 bg-black/70 px-4 py-4 backdrop-blur-md lg:px-8">
      <div className="mx-auto flex max-w-[1480px] flex-col gap-3 font-mono text-[9px] text-gray-500 sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="text-cyber-green">$</span> © {currentYear} Felix
          Webbo
        </p>
        <p className="inline-flex items-center gap-2 text-gray-400">
          <ShieldCheck size={14} className="text-cyber-green" aria-hidden="true" />
          {profile.footerLeft}
        </p>
        <div className="flex items-center gap-3">
          <a href={profile.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="text-gray-500 hover:text-cyber-green">
            <GitBranch size={14} aria-hidden="true" />
          </a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-gray-500 hover:text-cyber-green">
            <Briefcase size={14} aria-hidden="true" />
          </a>
          <a href={`mailto:${profile.email}`} aria-label="Email" className="text-gray-500 hover:text-cyber-green">
            <Mail size={14} aria-hidden="true" />
          </a>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {legalLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="transition-colors hover:text-cyber-green"
            >
              {link.label}
            </Link>
          ))}
        </div>
        <p className="text-[8px] uppercase tracking-wider">
          Terminal: <span className="text-cyber-green">Public / read only</span>
        </p>
      </div>
    </footer>
  );
}
