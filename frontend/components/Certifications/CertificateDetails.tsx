"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getPortfolioRecord,
  type Certificate,
} from "@/lib/portfolio";
import { Skeleton } from "@/components/UI/Skeleton";

function safeHttpsUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function CertificateDetails({ id }: { id: string }) {
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setCertificate(null);
    setError("");
    getPortfolioRecord<Certificate>("certificates", id)
      .then((record) => {
        if (active) setCertificate(record);
      })
      .catch(() => {
        if (active) setError("This certificate is temporarily unavailable. Please try again shortly.");
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div role="alert" className="rounded border border-red-500/30 p-4 text-sm text-red-300">
        {error}
      </div>
    );
  }
  if (!certificate) {
    return (
      <div role="status" aria-label="Loading certificate" className="mx-auto max-w-4xl space-y-5">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
        <span className="sr-only">Loading published credential…</span>
      </div>
    );
  }

  const previewUrl = safeHttpsUrl(certificate.thumbnailUrl);
  const fileUrl = safeHttpsUrl(certificate.certificateFileUrl);
  const verifyUrl = safeHttpsUrl(certificate.credentialUrl);

  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <Link href="/certifications" className="font-mono text-xs text-cyan-300 underline">
        ← All certifications
      </Link>
      <header>
        <p className="font-mono text-xs uppercase tracking-wider text-cyber-cyan">{certificate.issuer}</p>
        <h1 className="mt-2 text-3xl font-bold text-cyber-green">{certificate.title}</h1>
        {certificate.description && <p className="mt-3 text-sm leading-6 text-gray-400">{certificate.description}</p>}
      </header>
      {previewUrl && (
        <img
          src={previewUrl}
          alt={`${certificate.title} certificate`}
          className="max-h-[32rem] w-full rounded border border-cyber-green/20 object-contain"
        />
      )}
      <dl className="grid gap-4 rounded-lg border border-white/10 bg-black/30 p-4 sm:grid-cols-2">
        <div><dt className="text-[10px] uppercase text-gray-500">Issue date</dt><dd className="mt-1 text-sm text-gray-200">{certificate.issueDate}</dd></div>
        <div><dt className="text-[10px] uppercase text-gray-500">Expiry</dt><dd className="mt-1 text-sm text-gray-200">{certificate.doesNotExpire ? "Does not expire" : certificate.expiryDate || "Not provided"}</dd></div>
        <div><dt className="text-[10px] uppercase text-gray-500">Credential ID</dt><dd className="mt-1 break-all text-sm text-gray-200">{certificate.credentialId || "Not provided"}</dd></div>
        <div><dt className="text-[10px] uppercase text-gray-500">Verification status</dt><dd className="mt-1 text-sm text-gray-200">{certificate.verificationStatus.replaceAll("_", " ")}</dd></div>
      </dl>
      {certificate.skills.length > 0 && (
        <section>
          <h2 className="mb-2 font-mono text-xs uppercase tracking-wider text-cyber-cyan">Skills</h2>
          <ul className="flex flex-wrap gap-2">
            {certificate.skills.map((skill) => (
              <li key={skill} className="rounded border border-cyber-green/20 px-2 py-1 text-xs text-gray-300">{skill}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-4 font-mono text-xs">
        {fileUrl && <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-cyber-green underline">Open certificate</a>}
        {verifyUrl && <a href={verifyUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">Verify credential</a>}
      </div>
    </article>
  );
}
