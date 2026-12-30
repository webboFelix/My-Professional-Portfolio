"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { MarkdownRenderer } from "@/components/UI/MarkdownRenderer";
import { usePostBySlug } from "@/lib/hooks/usePosts";
import { GlassCard } from "@/components/UI/GlassCard";
import { Matrix3D } from "@/components/Effects/Matrix3D";
import { GlitchEffect } from "@/components/Effects/GlitchEffect";
import { RelativeTime } from "@/components/UI/RelativeTime";
import { DocumentViewer } from "@/components/UI/DocumentViewer";
import {
  getDocumentExtension,
  isPresentationDocument,
} from "@/lib/document";
import { ShareContent } from "@/components/ShareContent";

export default function PostDetailClient({
  params,
}: {
  params: { slug: string };
}) {
  const { post, loading, error } = usePostBySlug(params.slug);
  const [markdownContent, setMarkdownContent] = useState<string>("");
  const [loadingMarkdown, setLoadingMarkdown] = useState(false);
  const writeUpExtension = getDocumentExtension(post?.writeUp || "");

  useEffect(() => {
    if (post?.published && post.writeUp) {
      if (
        writeUpExtension === "pdf" ||
        isPresentationDocument(writeUpExtension)
      ) {
        setMarkdownContent("");
        setLoadingMarkdown(false);
        return;
      }
      setLoadingMarkdown(true);
      fetch(post.writeUp)
        .then((res) => {
          if (!res.ok) throw new Error("Unable to load Markdown content.");
          return res.text();
        })
        .then((content) => setMarkdownContent(content))
        .catch((err) => {
          console.error("Failed to load markdown:", err);
          setMarkdownContent("Failed to load content");
        })
        .finally(() => setLoadingMarkdown(false));
    } else if (post?.published && post.content) {
      // Fallback to old content field
      setMarkdownContent(post.content);
    } else {
      setMarkdownContent("");
      setLoadingMarkdown(false);
    }
  }, [post, writeUpExtension]);

  if (loading) {
    return (
      <div className="relative min-h-screen">
        <Matrix3D />
        <div className="relative z-10 flex items-center justify-center h-screen">
          <div className="text-center text-gray-500 font-mono">
            Loading post... [███░░░░░░]
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="relative min-h-screen">
        <Matrix3D />
        <div className="relative z-10 px-4 py-8 lg:px-10 lg:py-12">
          <div className="mx-auto max-w-4xl">
            <GlassCard>
              <div className="space-y-4">
                <h1 className="text-2xl font-bold text-red-400">
                  ❌ Post Not Found
                </h1>
                <p className="text-gray-400">
                  {error || "Could not load post"}
                </p>
                <Link
                  href="/posts"
                  className="inline-block mt-4 px-4 py-2 bg-cyber-green/20 text-cyber-green rounded border border-cyber-green/50 hover:bg-cyber-green/30 transition-colors"
                >
                  Back to Posts
                </Link>
              </div>
            </GlassCard>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <Matrix3D />
      <div className="relative z-10 px-4 py-8 lg:px-10 lg:py-12">
        <div className="mx-auto max-w-4xl space-y-8">
          {/* Navigation */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <Link
              href="/posts"
              className="text-sm text-cyber-green hover:text-lime-300 font-mono transition-colors"
            >
              ← Back to Posts
            </Link>
            <div className="flex items-center gap-2">
              {post.featured && (
                <span className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded-sm border border-amber-500/50 text-xs font-mono">
                  ★ FEATURED
                </span>
              )}
              <ShareContent
                title={post.title}
                description={post.excerpt}
                contentType="post"
                canonicalPath={`/posts/${encodeURIComponent(post.slug || params.slug)}`}
                thumbnail={post.coverImage}
              />
            </div>
          </motion.div>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <GlitchEffect intensity="medium">
              <h1 className="text-4xl font-bold text-cyber-green tracking-wider mb-4">
                {post.title}
              </h1>
            </GlitchEffect>
            <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
              <span className="font-mono">
                <RelativeTime date={post.publishedAt} />
              </span>
              <span>•</span>
              <span className="text-gray-400">
                {Math.ceil((markdownContent || "").split(" ").length / 200)} min
                read
              </span>
            </div>
          </motion.div>

          {/* Cover Image */}
          {post.coverImage && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <GlassCard>
                <div className="relative w-full h-96 rounded-lg overflow-hidden border border-cyber-green/30">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="px-3 py-2 bg-cyber-green/20 text-cyber-green rounded border border-cyber-green/30 hover:bg-cyber-green/30 transition-colors text-sm font-mono"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            {!post.published ? (
              <GlassCard>
                <div className="space-y-3 text-center">
                  <h2 className="text-lg font-bold text-amber-400 font-mono">
                    Write-up unavailable
                  </h2>
                  <p className="text-gray-400">
                    This write-up is not published yet. It will be available
                    after the expiration period.
                  </p>
                </div>
              </GlassCard>
            ) : loadingMarkdown ? (
              <GlassCard>
                <div className="text-center text-gray-500 font-mono">
                  Loading content...
                </div>
              </GlassCard>
            ) : (
              <GlassCard>
                {post.writeUp &&
                (writeUpExtension === "pdf" ||
                  isPresentationDocument(writeUpExtension)) ? (
                  <DocumentViewer
                    title={post.title}
                    url={post.writeUp}
                    previewUrl={post.writeUpPreview}
                    extension={writeUpExtension}
                  />
                ) : (
                  <MarkdownRenderer content={markdownContent} />
                )}
              </GlassCard>
            )}
          </motion.div>

          {/* Excerpt */}
          {post.excerpt && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <GlassCard>
                <div className="space-y-2">
                  <h2 className="text-lg font-bold text-cyber-green font-mono">
                    $ Summary
                  </h2>
                  <p className="text-gray-400 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>
              </GlassCard>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
