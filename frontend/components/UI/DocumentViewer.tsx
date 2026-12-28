"use client";

import { useRef, useState } from "react";
import { Download, Expand, FileWarning, Loader2 } from "lucide-react";
import {
  getDocumentDownloadUrl,
  isPresentationDocument,
} from "@/lib/document";

interface DocumentViewerProps {
  title: string;
  url: string;
  previewUrl?: string;
  extension: string;
}

export function DocumentViewer({
  title,
  url,
  previewUrl,
  extension,
}: DocumentViewerProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const preview = previewUrl || (extension === "pdf" ? url : "");
  const canPreview = Boolean(preview);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-400">
          {isPresentationDocument(extension)
            ? "Presentation preview"
            : "PDF preview"}
          {" · "}Use the viewer toolbar for page navigation and zoom.
        </p>
        <div className="flex gap-2">
          {canPreview && (
            <button
              type="button"
              onClick={() => void frameRef.current?.requestFullscreen?.()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-200 transition hover:bg-white/5"
            >
              <Expand size={16} /> Full screen
            </button>
          )}
          <a
            href={getDocumentDownloadUrl(url)}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-sm text-cyan-300 transition hover:bg-cyan-400/20"
          >
            <Download size={16} /> Download original
          </a>
        </div>
      </div>
      {!canPreview ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-6 text-center">
          <FileWarning className="text-amber-300" size={30} />
          <p className="text-sm text-amber-100">
            This presentation does not have a generated preview yet.
          </p>
        </div>
      ) : failed ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/5 p-6 text-sm text-red-300">
          The document preview could not be loaded. Download the original file
          to open it.
        </div>
      ) : (
        <div className="relative min-h-[65vh] overflow-hidden rounded-xl border border-white/10 bg-white">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-slate-950 text-sm text-gray-300">
              <Loader2 className="animate-spin text-cyan-400" size={18} />
              Loading document preview...
            </div>
          )}
          <iframe
            ref={frameRef}
            title={`${title} preview`}
            src={`${preview}#toolbar=1&navpanes=1&view=FitH`}
            onLoad={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setFailed(true);
            }}
            allowFullScreen
            className="h-[65vh] min-h-[420px] w-full border-0"
          />
        </div>
      )}
    </section>
  );
}
