"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, EyeOff, FileText, FlaskConical, FolderKanban, Video } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { listAll } from "@/lib/api";

type Range = "30" | "90" | "all";

interface AnalyticsRecord {
  $id?: string;
  id?: string;
  title?: string;
  date?: string;
  createdAt?: string;
  updatedAt?: string;
  published?: boolean;
}

interface Collection {
  type: "Post" | "Lab" | "Project" | "Video";
  href: string;
  records: AnalyticsRecord[];
}

const collectionInfo = [
  { type: "Post" as const, path: "/posts", href: "/posts", icon: FileText, color: "#38bdf8" },
  { type: "Lab" as const, path: "/labs", href: "/labs", icon: FlaskConical, color: "#a78bfa" },
  { type: "Project" as const, path: "/projects", href: "/projects", icon: FolderKanban, color: "#34d399" },
  { type: "Video" as const, path: "/videos", href: "/videos", icon: Video, color: "#f59e0b" },
];

function getDate(record: AnalyticsRecord) {
  const raw = record.updatedAt || record.date || record.createdAt;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export default function AnalyticsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [range, setRange] = useState<Range>("90");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all(collectionInfo.map((item) => listAll(item.path)))
      .then((responses) => {
        if (!active) return;
        setCollections(
          responses.map((response, index) => ({
            type: collectionInfo[index].type,
            href: collectionInfo[index].href,
            records: Array.isArray(response.data) ? response.data : [],
          })),
        );
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allRecords = useMemo(
    () => collections.flatMap((collection) =>
      collection.records.map((record) => ({ ...record, type: collection.type, href: collection.href })),
    ),
    [collections],
  );
  const publishedCount = allRecords.filter((record) => record.published === true).length;
  const draftCount = allRecords.filter((record) => record.published === false).length;
  const untrackedStatusCount = allRecords.filter((record) => typeof record.published !== "boolean").length;
  const datedRecords = allRecords
    .map((record) => ({ record, date: getDate(record) }))
    .filter((entry): entry is { record: typeof allRecords[number]; date: Date } => entry.date !== null);
  const latestDate = Math.max(0, ...datedRecords.map((entry) => entry.date.getTime()));
  const earliestDate = Math.min(latestDate, ...datedRecords.map((entry) => entry.date.getTime()));
  const rangeEnd = latestDate;
  const rangeStart = range === "all"
    ? earliestDate
    : Math.max(0, rangeEnd - Number(range) * 24 * 60 * 60 * 1000);
  const rangedRecords = datedRecords
    .filter((entry) => entry.date.getTime() >= rangeStart && entry.date.getTime() <= rangeEnd)
    .map((entry) => entry.record);
  const buckets = useMemo(() => {
    const numberOfBuckets = range === "30" ? 6 : range === "90" ? 6 : 8;
    const dates = rangedRecords.map(getDate).filter((date): date is Date => date !== null);
    const start = rangeStart;
    const duration = Math.max(1, rangeEnd - start);
    const bucketWidth = duration / numberOfBuckets;
    return Array.from({ length: numberOfBuckets }, (_, index) => {
      const midpoint = new Date(start + bucketWidth * (index + 0.5));
      const count = dates.filter((date) => {
        const offset = date.getTime() - start;
        return offset >= index * bucketWidth && offset < (index + 1) * bucketWidth;
      }).length;
      return {
        label: new Intl.DateTimeFormat(undefined, { month: "short", day: range === "30" ? "numeric" : undefined }).format(midpoint),
        count,
      };
    });
  }, [range, rangeEnd, rangeStart, rangedRecords]);
  const maxBucket = Math.max(1, ...buckets.map((bucket) => bucket.count));

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="A data-backed view of your portfolio content. View and visitor metrics are not collected by the current system."
      />

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Analytics could not be loaded from the API. Try refreshing once the backend is available.
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-4">
          <section aria-label="Portfolio metrics" className="page-metrics">
            {[
              { label: "Total content", value: allRecords.length },
              { label: "Published (tracked)", value: publishedCount },
              { label: "Drafts (tracked)", value: draftCount },
              { label: "Status not tracked", value: untrackedStatusCount },
            ].map((metric) => (
              <div key={metric.label} className="page-metric">
                <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-slate-500">{metric.label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{metric.value.toLocaleString()}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
            <div className="dashboard-panel">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Record dates</p>
                  <h2 className="mt-1 text-base font-semibold text-white">Content activity</h2>
                  <p className="mt-1 text-xs text-slate-500">Date span ends at the newest available saved record.</p>
                </div>
                <div className="flex rounded-lg border border-white/[0.07] bg-black/10 p-0.5">
                  {(["30", "90", "all"] as const).map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={range === value}
                      onClick={() => setRange(value)}
                      className={`rounded-md px-2.5 py-1.5 text-[10px] transition ${range === value ? "bg-blue-500/20 text-blue-200" : "text-slate-500 hover:text-slate-200"}`}
                    >
                      {value === "all" ? "All time" : `${value}-day span`}
                    </button>
                  ))}
                </div>
              </div>
              {rangedRecords.length ? (
                <div className="flex h-56 items-end gap-2 border-b border-l border-white/[0.07] px-2 pb-0">
                  {buckets.map((bucket, index) => (
                    <div key={`${bucket.label}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[10px] tabular-nums text-slate-500">{bucket.count || ""}</span>
                      <div
                        className="w-full max-w-12 rounded-t-md bg-gradient-to-t from-blue-600/70 to-cyan-300/80 transition-[height] duration-300"
                        style={{ height: `${Math.max(bucket.count ? 8 : 2, (bucket.count / maxBucket) * 150)}px` }}
                        title={`${bucket.label}: ${bucket.count} records`}
                      />
                      <span className="h-5 text-[9px] text-slate-600">{bucket.label}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-white/[0.08] text-center text-xs text-slate-500">
                  No saved content dates in this period.
                </div>
              )}
            </div>

            <div className="dashboard-panel">
              <div className="mb-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Portfolio mix</p>
                <h2 className="mt-1 text-base font-semibold text-white">Content distribution</h2>
              </div>
              <div className="space-y-4">
                {collectionInfo.map((item) => {
                  const count = collections.find((collection) => collection.type === item.type)?.records.length ?? 0;
                  const share = allRecords.length ? (count / allRecords.length) * 100 : 0;
                  const Icon = item.icon;
                  return (
                    <Link key={item.type} href={item.href} className="block">
                      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                        <span className="flex items-center gap-2 text-slate-300">
                          <Icon size={15} style={{ color: item.color }} /> {item.type}s
                        </span>
                        <span className="tabular-nums text-slate-400">{count} <span className="text-slate-600">({Math.round(share)}%)</span></span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                        <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: item.color }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-6 flex items-start gap-2 rounded-lg bg-white/[0.025] px-3 py-2.5 text-[10px] leading-4 text-slate-500">
                <EyeOff size={13} className="mt-0.5 shrink-0 text-slate-600" />
                Views, visitors, and engagement are not tracked by the current APIs.
              </div>
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Collection totals</p>
                <h2 className="mt-1 text-base font-semibold text-white">Manage your content</h2>
              </div>
              <ArrowUpRight size={17} className="text-slate-500" />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {collectionInfo.map((item) => {
                const count = collections.find((collection) => collection.type === item.type)?.records.length ?? 0;
                const Icon = item.icon;
                return (
                  <Link key={item.type} href={item.href} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 transition hover:border-white/[0.14] hover:bg-white/[0.04]">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/[0.04]" style={{ color: item.color }}><Icon size={17} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-slate-400">{item.type}s</span>
                      <span className="mt-1 block text-lg font-semibold text-white">{count}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">Open</span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
