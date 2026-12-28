'use client';

import { GlassCard } from '@/components/UI/GlassCard';
import type { Lab } from '@/lib/api';
import { RelativeTime } from '@/components/UI/RelativeTime';

interface ActivityFeedProps {
  labs: Lab[];
  status: 'loading' | 'ready' | 'error';
}

export function ActivityFeed({ labs, status }: ActivityFeedProps) {
  const active = labs.filter((l) => l.status === 'active').slice(0, 5);

  return (
    <GlassCard title="Active Labs Feed" glow="cyan">
      <ul className="space-y-3">
        {status === 'loading' ? (
          <li className="font-mono text-sm text-gray-500">Loading active labs…</li>
        ) : status === 'error' ? (
          <li role="status" className="font-mono text-sm text-cyber-red">
            Unable to load active labs. Check the API connection and try again.
          </li>
        ) : active.length === 0 ? (
          <li className="font-mono text-sm text-gray-500">No active labs are available.</li>
        ) : (
          active.map((lab) => (
            <li key={lab.id} className="flex items-start gap-3 border-b border-cyber-border/50 pb-3 last:border-0">
              <span className="mt-1 h-2 w-2 shrink-0 animate-pulse rounded-full bg-cyber-green" />
              <div>
                <p className="font-mono text-sm text-cyber-cyan">{lab.title}</p>
                <p className="text-xs text-gray-500">{lab.category} · {lab.difficulty}</p>
                <p className="mt-1 text-xs text-gray-400 line-clamp-2">{lab.description}</p>
              </div>
            </li>
          ))
        )}
      </ul>
      {labs.length > 0 && (
        <p className="mt-3 font-mono text-[10px] text-gray-600">
          Last sync: <RelativeTime date={labs[0]?.createdAt} />
        </p>
      )}
    </GlassCard>
  );
}
