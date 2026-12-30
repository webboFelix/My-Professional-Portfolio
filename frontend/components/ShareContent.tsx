"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { sanitizeReturnTo } from "@/lib/returnTo.mjs";
import { createSocialShareLinks } from "@/lib/shareLinks.mjs";

type ShareContentProps = {
  title: string;
  description?: string;
  contentType: "post" | "lab" | "video" | "project" | "cheatsheet";
  canonicalPath: string;
  thumbnail?: string;
  shareText?: string;
};

const shareOptionClass =
  "flex w-full items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs text-slate-200 transition hover:border-cyan-300/40 hover:bg-cyan-300/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300";

export function ShareContent({
  title,
  description = "",
  contentType,
  canonicalPath,
  thumbnail,
  shareText,
}: ShareContentProps) {
  const [open, setOpen] = useState(false);
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [feedback, setFeedback] = useState("");
  const [nativeShareAvailable, setNativeShareAvailable] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const text = shareText?.trim() || description.trim() || title;

  useEffect(() => {
    const path = sanitizeReturnTo(canonicalPath);
    if (!path) {
      setCanonicalUrl("");
      return;
    }

    const url = new URL(path, window.location.origin);
    if (url.origin !== window.location.origin) {
      setCanonicalUrl("");
      return;
    }
    setCanonicalUrl(url.toString());
    setNativeShareAvailable(typeof navigator.share === "function");
  }, [canonicalPath]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  const copyCanonicalLink = async () => {
    if (!canonicalUrl) {
      setFeedback("The content link is unavailable.");
      return;
    }

    try {
      await navigator.clipboard.writeText(canonicalUrl);
    } catch {
      const input = document.createElement("textarea");
      input.value = canonicalUrl;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      if (!copied) {
        setFeedback("Could not copy the content link.");
        return;
      }
    }

    setFeedback("Canonical link copied.");
    window.setTimeout(() => setFeedback(""), 2200);
  };

  const shareNatively = async () => {
    if (!canonicalUrl) return;
    if (typeof navigator.share !== "function") {
      await copyCanonicalLink();
      return;
    }

    try {
      await navigator.share({ title, text, url: canonicalUrl });
      setOpen(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copyCanonicalLink();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && event.target instanceof HTMLButtonElement) {
      event.preventDefault();
      menuRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    }
  };

  const socialLinks = canonicalUrl
    ? createSocialShareLinks({ url: canonicalUrl, title, text })
    : [];

  return (
    <div
      className="relative inline-flex"
      ref={containerRef}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        aria-label={`Share ${contentType}: ${title}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/[0.06] px-3 py-2 text-xs font-mono text-cyan-100 transition hover:border-cyan-200/50 hover:bg-cyan-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        <Share2 size={14} aria-hidden="true" />
        Share
      </button>

      {open && (
        <div
          id={menuId}
          ref={menuRef}
          className="absolute right-0 top-full z-[80] mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-cyan-300/20 bg-[#08111d] p-3 shadow-2xl shadow-black/60"
          aria-label={`Share ${contentType}`}
        >
          <div className="mb-3 flex items-center gap-3 border-b border-white/10 pb-3">
            {thumbnail && (
              <img
                src={thumbnail}
                alt=""
                className="h-10 w-14 rounded-md border border-white/10 object-cover"
              />
            )}
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-cyan-300">
                Share {contentType}
              </p>
              <p className="truncate text-xs font-semibold text-slate-100">
                {title}
              </p>
            </div>
          </div>

          <div className="grid gap-2">
            {nativeShareAvailable && (
              <button
                type="button"
                className={shareOptionClass}
                onClick={() => void shareNatively()}
              >
                <Share2 size={14} className="mr-2 text-cyan-300" aria-hidden="true" />
                Share with device
              </button>
            )}
            <button
              type="button"
              className={shareOptionClass}
              onClick={() => void copyCanonicalLink()}
            >
              {feedback === "Canonical link copied." ? (
                <Check size={14} className="mr-2 text-emerald-300" aria-hidden="true" />
              ) : (
                <Copy size={14} className="mr-2 text-cyan-300" aria-hidden="true" />
              )}
              Copy canonical link
            </button>
            {socialLinks.map(({ platform, href }) => (
              <a
                key={platform}
                href={href}
                target={platform === "Email" ? undefined : "_blank"}
                rel={platform === "Email" ? undefined : "noopener noreferrer"}
                className={shareOptionClass}
              >
                {platform}
              </a>
            ))}
          </div>
          {feedback && (
            <p
              className={`mt-2 text-xs ${feedback === "Canonical link copied." ? "text-emerald-300" : "text-rose-300"}`}
              role={feedback === "Canonical link copied." ? "status" : "alert"}
            >
              {feedback}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
