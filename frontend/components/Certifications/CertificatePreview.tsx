"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/UI/Skeleton";
import {
  getPortfolioPage,
  type Certificate,
} from "@/lib/portfolio";

export function CertificatePreview() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPortfolioPage<Certificate>("certificates", { limit: 3 })
      .then((result) => {
        if (active) setCertificates(result.items);
      })
      .catch(() => {
        if (active) setError("Certificates are temporarily unavailable. Please try again shortly.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {error ? (
        <p role="alert" className="text-sm text-red-300">{error}</p>
      ) : loading ? (
        <div role="status" aria-label="Loading certificates" className="space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2 w-1/2" />
              </div>
            </div>
          ))}
          <span className="sr-only">Loading published certificates…</span>
        </div>
      ) : certificates.length ? (
        <ul className="space-y-2">
          {certificates.map((certificate) => (
            <li
              key={certificate.id}
              className="flex items-center gap-2 border-b border-white/5 pb-2 last:border-0"
            >
              {certificate.thumbnailUrl ? (
                <img
                  src={certificate.thumbnailUrl}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded border border-cyber-cyan/20 object-cover"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-cyber-cyan/25 bg-cyber-cyan/5 text-cyber-cyan">
                  <Award size={15} aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 font-mono text-[10px] text-gray-100">
                  {certificate.title}
                </p>
                <p className="mt-0.5 line-clamp-1 font-mono text-[8px] text-gray-500">
                  {certificate.issuer} · {certificate.issueDate}
                </p>
              </div>
              {certificate.credentialUrl && (
                <a
                  href={certificate.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Verify ${certificate.title}`}
                  className="shrink-0 rounded border border-white/10 p-1.5 text-gray-500 hover:border-cyber-green/40 hover:text-cyber-green"
                >
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-500">No published certificates are available.</p>
      )}
      <div className="mt-4 text-center">
        <Link
          href="/certifications"
          className="inline-flex items-center gap-1.5 rounded-md border border-cyber-cyan/40 px-3 py-1.5 font-mono text-[9px] text-cyber-cyan transition-colors hover:bg-cyber-cyan/10"
        >
          <Award size={12} aria-hidden="true" />
          View all certifications
        </Link>
      </div>
    </div>
  );
}
