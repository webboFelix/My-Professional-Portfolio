'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ReactNode } from 'react';
import {
  Activity,
  Award,
  Clock3,
  Code2,
  FolderKanban,
  Handshake,
  Terminal,
  UserRound,
} from 'lucide-react';

const titleIcons = {
  activity: Activity,
  award: Award,
  code: Code2,
  contact: Handshake,
  projects: FolderKanban,
  profile: UserRound,
  terminal: Terminal,
  time: Clock3,
};

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  glow?: 'green' | 'cyan' | 'magenta';
  titleIcon?: keyof typeof titleIcons;
}

const glowMap = {
  green: 'border-cyber-green/30 shadow-neon',
  cyan: 'border-cyber-cyan/30 shadow-neon-cyan',
  magenta: 'border-cyber-magenta/30',
};

export function GlassCard({ children, className, title, glow = 'green', titleIcon }: GlassCardProps) {
  const TitleIcon = titleIcon ? titleIcons[titleIcon] : null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className={cn(
        'relative overflow-hidden rounded-lg border bg-cyber-panel/80 backdrop-blur-md cyber-border',
        glowMap[glow],
        className
      )}
    >
      {title && (
        <div className="border-b border-cyber-border px-4 py-2 font-mono text-xs uppercase tracking-widest text-cyber-green">
          <div className="flex items-center gap-2">
            {TitleIcon && <TitleIcon size={14} aria-hidden="true" />}
            <span>{title}</span>
          </div>
        </div>
      )}
      <div className="p-4">{children}</div>
    </motion.div>
  );
}
