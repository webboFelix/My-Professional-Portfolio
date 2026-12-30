"use client";

import Link from "next/link";
import { useVideoBySlug } from "@/lib/hooks/useVideos";
import { ShareContent } from "@/components/ShareContent";
import { GlassCard } from "@/components/UI/GlassCard";
import { GlitchEffect } from "@/components/Effects/GlitchEffect";
import { Matrix3D } from "@/components/Effects/Matrix3D";
import { RelativeTime } from "@/components/UI/RelativeTime";

export default function VideoDetailClient({ slug }: { slug: string }) {
  const { video, loading, error } = useVideoBySlug(slug);

  if (loading || !video) {
    return (
      <div className="relative min-h-screen">
        <Matrix3D />
        <div className="relative z-10 flex min-h-screen items-center justify-center font-mono text-gray-500">
          {error ? "Video not found." : "Loading video... [███░░░░░░]"}
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <Matrix3D />
      <div className="relative z-10 space-y-8 px-4 py-8 lg:px-10 lg:py-12">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/videos"
              className="font-mono text-sm text-cyber-green transition-colors hover:text-lime-300"
            >
              ← Back to Videos
            </Link>
            <ShareContent
              title={video.title}
              description={video.description}
              contentType="video"
              canonicalPath={`/videos/${encodeURIComponent(video.slug || slug)}`}
              thumbnail={video.thumbnail}
            />
          </div>

          <GlitchEffect intensity="medium">
            <h1 className="text-3xl font-bold tracking-wider text-cyber-green sm:text-4xl">
              {video.title}
            </h1>
          </GlitchEffect>
          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
            {video.category && (
              <span className="rounded border border-cyan-300/20 bg-cyan-300/[0.06] px-2 py-1 font-mono text-cyan-200">
                {video.category}
              </span>
            )}
            {video.duration !== undefined && (
              <span className="font-mono">
                {Math.floor(video.duration / 60)}:
                {Math.floor(video.duration % 60).toString().padStart(2, "0")}
              </span>
            )}
            <span className="font-mono">
              <RelativeTime date={video.createdAt} />
            </span>
          </div>

          <GlassCard>
            <video
              controls
              preload="metadata"
              poster={video.thumbnail}
              className="aspect-video w-full rounded-lg bg-black"
              aria-label={video.title}
            >
              <source src={video.url} />
              Your browser does not support embedded video playback.
            </video>
          </GlassCard>

          <GlassCard>
            <div className="space-y-4">
              <h2 className="font-mono text-lg font-bold text-cyber-green">
                $ Description
              </h2>
              <p className="whitespace-pre-wrap leading-relaxed text-gray-300">
                {video.description}
              </p>
              {video.tags && video.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  {video.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-cyan-300/20 bg-cyan-300/[0.06] px-2 py-1 font-mono text-xs text-cyan-100"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
