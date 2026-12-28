"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  getPortfolioPage,
  type Certificate,
  type PortfolioPage,
} from "@/lib/portfolio";
import { Skeleton } from "@/components/UI/Skeleton";

const verificationLabels: Record<string, string> = {
  not_provided: "No verification link",
  link_available: "Verification link available",
  manually_verified: "Manually verified",
  unavailable: "Verification unavailable",
};

function publicUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function CertificateGallery() {
  const [page, setPage] = useState<PortfolioPage<Certificate> | null>(null);
  const [query, setQuery] = useState("");
  const [issuer, setIssuer] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState({
    query: "",
    issuer: "",
    category: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getPortfolioPage<Certificate>("certificates", {
        page: pageNumber,
        limit: 12,
        search: appliedFilters.query || undefined,
        issuer: appliedFilters.issuer || undefined,
        category: appliedFilters.category || undefined,
      });
      setPage(result);
    } catch {
      setError("Certificates are temporarily unavailable. Please try again shortly.");
      setPage(null);
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, pageNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAppliedFilters({
      query: query.trim(),
      issuer: issuer.trim(),
      category: category.trim(),
    });
    setPageNumber(1);
  };

  const certificates = page?.items ?? [];
  const totalPages = page ? Math.max(1, Math.ceil(page.total / page.limit)) : 1;

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyber-cyan">
          $ query portfolio.certificates
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-wide text-cyber-green sm:text-4xl">
          Certifications
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-400">
          Published credentials and issuer verification details. Only records approved for public display are returned.
        </p>
      </header>

      <form
        onSubmit={submitFilters}
        className="grid gap-3 rounded-lg border border-cyber-green/20 bg-black/50 p-4 md:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <label className="space-y-1 text-[10px] uppercase tracking-wider text-gray-500">
          Search
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full rounded border border-white/10 bg-[#080D13] px-3 py-2 text-sm normal-case text-gray-100 outline-none focus:border-cyber-green/60"
            maxLength={100}
            placeholder="Title, issuer, or description"
          />
        </label>
        <label className="space-y-1 text-[10px] uppercase tracking-wider text-gray-500">
          Issuer
          <input
            value={issuer}
            onChange={(event) => setIssuer(event.target.value)}
            className="w-full rounded border border-white/10 bg-[#080D13] px-3 py-2 text-sm normal-case text-gray-100 outline-none focus:border-cyber-green/60"
            maxLength={100}
            placeholder="Issuer name"
          />
        </label>
        <label className="space-y-1 text-[10px] uppercase tracking-wider text-gray-500">
          Category
          <input
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-full rounded border border-white/10 bg-[#080D13] px-3 py-2 text-sm normal-case text-gray-100 outline-none focus:border-cyber-green/60"
            maxLength={80}
            placeholder="Category"
          />
        </label>
        <button
          type="submit"
          className="self-end rounded border border-cyber-green/50 px-4 py-2 font-mono text-xs text-cyber-green hover:bg-cyber-green/10"
        >
          Filter
        </button>
      </form>

      {loading && (
        <div
          role="status"
          aria-label="Loading certificates"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="overflow-hidden rounded-lg border border-cyber-green/20 bg-cyber-panel/70 p-4">
              <Skeleton className="h-40 rounded-none" />
              <Skeleton className="mt-4 h-4 w-2/3" />
              <Skeleton className="mt-3 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
            </div>
          ))}
          <span className="sr-only">Loading published certificates…</span>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {!loading && !error && certificates.length === 0 && (
        <div className="rounded-lg border border-dashed border-cyber-green/25 bg-black/30 p-8 text-center">
          <p className="font-mono text-sm text-gray-300">No published certificates are available.</p>
          <p className="mt-2 text-xs text-gray-500">Draft and unpublished credentials are not shown publicly.</p>
        </div>
      )}

      {!loading && certificates.length > 0 && (
        <>
          <p className="font-mono text-xs text-gray-500">
            {page?.total} published credential(s) · page {pageNumber} of {totalPages}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {certificates.map((certificate) => {
              const imageUrl = publicUrl(certificate.thumbnailUrl);
              const verifyUrl = publicUrl(certificate.credentialUrl);
              const fileUrl = publicUrl(certificate.certificateFileUrl);
              return (
                <article
                  key={certificate.id}
                  className="overflow-hidden rounded-lg border border-cyber-green/20 bg-cyber-panel/70 transition-colors hover:border-cyber-green/50"
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={`${certificate.title} certificate preview`}
                      loading="lazy"
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-black/40 font-mono text-4xl text-cyber-green/60" aria-hidden="true">
                      ◈
                    </div>
                  )}
                  <div className="space-y-3 p-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-cyber-cyan">
                        {certificate.issuer}
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-white">{certificate.title}</h2>
                    </div>
                    <p className="text-xs leading-5 text-gray-400">
                      {certificate.description || "No description provided."}
                    </p>
                    <div className="space-y-1 text-[11px] text-gray-400">
                      <p>Issued: {new Date(certificate.issueDate).toLocaleDateString()}</p>
                      <p>
                        Expiry: {certificate.doesNotExpire ? "Does not expire" : certificate.expiryDate || "Not provided"}
                      </p>
                      <p>
                        Verification: {verificationLabels[certificate.verificationStatus] ?? "Status not specified"}
                      </p>
                    </div>
                    {certificate.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {certificate.skills.map((skill) => (
                          <span key={skill} className="rounded border border-cyber-cyan/20 px-2 py-1 text-[10px] text-cyan-200">
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 border-t border-white/10 pt-3 font-mono text-xs">
                      <Link href={`/certifications/${encodeURIComponent(certificate.id)}`} className="text-cyber-green underline">
                        Details
                      </Link>
                      {fileUrl && (
                        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                          View certificate
                        </a>
                      )}
                      {verifyUrl && (
                        <a href={verifyUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
                          Verify credential
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <nav aria-label="Certificate pagination" className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPageNumber((value) => Math.max(1, value - 1))}
              disabled={pageNumber <= 1 || loading}
              className="rounded border border-white/15 px-3 py-2 text-xs text-gray-300 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-mono text-xs text-gray-500">{pageNumber} / {totalPages}</span>
            <button
              type="button"
              onClick={() => setPageNumber((value) => Math.min(totalPages, value + 1))}
              disabled={pageNumber >= totalPages || loading}
              className="rounded border border-white/15 px-3 py-2 text-xs text-gray-300 disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
