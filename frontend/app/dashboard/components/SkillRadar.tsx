"use client";

import { GlassCard } from '@/components/UI/GlassCard';
import { skillGroups } from '@/lib/profile';

export function SkillRadar() {
  return (
    <GlassCard title="Skills & Expertise" className="min-h-[320px]">
      <div className="grid gap-4 sm:grid-cols-2">
        {skillGroups.map((group) => (
          <section key={group.title} className="rounded border border-cyber-green/15 bg-black/20 p-3">
            <h3 className="font-mono text-xs text-cyber-green">{group.title}</h3>
            <p className="mt-2 text-xs leading-5 text-gray-400">{group.skills.join(" · ")}</p>
          </section>
        ))}
      </div>
    </GlassCard>
  );
}
