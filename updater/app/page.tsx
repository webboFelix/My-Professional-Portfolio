"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  FileText,
  FlaskConical,
  FolderKanban,
  Mail,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Video,
  Zap,
} from "lucide-react";
import api, { listAll } from "@/lib/api";
import { useStats } from "@/components/providers/StatsProvider";
import { Card } from "@/components/ui/Card";
import { StatCardSkeleton } from "@/components/ui/LoadingSkeleton";

type Range = "7d" | "30d" | "90d" | "all";
type Collection = "Post" | "Lab" | "Project" | "Video" | "Message";

interface SourceRecord {
  $id?: string;
  id?: string;
  title?: string;
  name?: string;
  message?: string;
  date?: string;
  createdAt?: string;
  updatedAt?: string;
  $createdAt?: string;
}

interface ActivityItem {
  id: string;
  title: string;
  type: Collection;
  date: Date;
  href: string;
}

interface Bucket {
  label: string;
  count: number;
}

const statConfig = [
  {
    key: "posts" as const,
    title: "Posts",
    icon: FileText,
    href: "/posts",
    color: "#38bdf8",
    empty: "No posts yet",
  },
  {
    key: "labs" as const,
    title: "Labs",
    icon: FlaskConical,
    href: "/labs",
    color: "#a78bfa",
    empty: "No labs yet",
  },
  {
    key: "projects" as const,
    title: "Projects",
    icon: FolderKanban,
    href: "/projects",
    color: "#34d399",
    empty: "No projects yet",
  },
  {
    key: "videos" as const,
    title: "Videos",
    icon: Video,
    href: "/videos",
    color: "#f59e0b",
    empty: "No videos yet",
  },
  {
    key: "contacts" as const,
    title: "Messages",
    icon: Mail,
    href: "/contacts",
    color: "#22d3ee",
    empty: "No messages yet",
  },
];

const quickActions = [
  {
    label: "New Post",
    detail: "Write an article",
    href: "/posts/new",
    icon: FileText,
    accent: "text-sky-300",
    surface: "from-sky-500/15 to-blue-500/5",
  },
  {
    label: "New Lab",
    detail: "Document a walkthrough",
    href: "/labs/new",
    icon: FlaskConical,
    accent: "text-violet-300",
    surface: "from-violet-500/15 to-fuchsia-500/5",
  },
  {
    label: "New Project",
    detail: "Showcase your work",
    href: "/projects/new",
    icon: FolderKanban,
    accent: "text-emerald-300",
    surface: "from-emerald-500/15 to-teal-500/5",
  },
  {
    label: "New Video",
    detail: "Add a video",
    href: "/videos/new",
    icon: Video,
    accent: "text-amber-300",
    surface: "from-amber-500/15 to-orange-500/5",
  },
];

function recordDate(record: SourceRecord) {
  const raw = record.date || record.createdAt || record.$createdAt || record.updatedAt;
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTimeAgo(date: Date, now: Date) {
  const difference = now.getTime() - date.getTime();
  const seconds = Math.floor(Math.abs(difference) / 1000);
  if (seconds < 60) return difference >= 0 ? "Just now" : "In a moment";

  const units = [
    { seconds: 31_536_000, singular: "yr", plural: "yrs" },
    { seconds: 2_592_000, singular: "mo", plural: "mos" },
    { seconds: 86_400, singular: "day", plural: "days" },
    { seconds: 3_600, singular: "hr", plural: "hrs" },
    { seconds: 60, singular: "min", plural: "mins" },
  ];
  const unit = units.find((candidate) => seconds >= candidate.seconds);
  if (!unit) return "Just now";

  const amount = Math.floor(seconds / unit.seconds);
  const label = amount === 1 ? unit.singular : unit.plural;
  return difference >= 0 ? `${amount} ${label} ago` : `In ${amount} ${label}`;
}

function buildBuckets(records: ActivityItem[], range: Range): Bucket[] {
  const now = new Date();
  const validDates = records.map((record) => record.date.getTime());
  const start = range === "all"
    ? new Date(Math.min(...validDates, now.getTime()))
    : new Date(now.getTime() - Number.parseInt(range, 10) * 24 * 60 * 60 * 1000);
  const elapsed = Math.max(24 * 60 * 60 * 1000, now.getTime() - start.getTime());
  const bucketCount = range === "7d" ? 7 : range === "all" ? 8 : 6;
  const bucketSize = elapsed / bucketCount;
  const formatter = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: range === "7d" ? "numeric" : undefined,
  });
  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const midpoint = new Date(start.getTime() + bucketSize * (index + 0.5));
    return { label: formatter.format(midpoint), count: 0 };
  });

  for (const record of records) {
    const offset = record.date.getTime() - start.getTime();
    if (offset < 0 || offset > elapsed) continue;
    const index = Math.min(bucketCount - 1, Math.floor(offset / bucketSize));
    buckets[index].count += 1;
  }
  return buckets;
}

function toPath(buckets: Bucket[]) {
  const max = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const points = buckets.map((bucket, index) => ({
    x: 28 + (index / Math.max(1, buckets.length - 1)) * 520,
    y: 128 - (bucket.count / max) * 92,
  }));
  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const area = `${line} L 548 140 L 28 140 Z`;
  return { line, area, points };
}

function HealthRow({
  label,
  detail,
  status,
}: {
  label: string;
  detail: string;
  status: "healthy" | "degraded" | "offline" | "unknown";
}) {
  const statusLabel = {
    healthy: "Operational",
    degraded: "Degraded",
    offline: "Offline",
    unknown: "Unknown",
  }[status];

  return (
    <div className="health-indicator" data-status={status}>
      <span className="status-dot" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-slate-200">{label}</p>
        <p className="mt-1 truncate text-[10px] text-slate-500">{detail}</p>
      </div>
      <span className="shrink-0 text-[10px] font-medium text-slate-400">
        {statusLabel}
      </span>
    </div>
  );
}

export default function Dashboard() {
  const { stats, loading, error: databaseError } = useStats();
  const [range, setRange] = useState<Range>("90d");
  const [records, setRecords] = useState<ActivityItem[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState(false);
  const [backendStatus, setBackendStatus] = useState<
    "checking" | "healthy" | "offline"
  >("checking");
  const [clock, setClock] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setClock(new Date());
    const initialTimer = window.setTimeout(updateClock, 0);
    const timer = window.setInterval(updateClock, 30_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/health", { cache: "no-store" })
      .then((response) => {
        if (active) setBackendStatus(response.ok ? "healthy" : "offline");
      })
      .catch(() => {
        if (active) setBackendStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const sources: { path: string; type: Collection; href: string }[] = [
      { path: "/posts", type: "Post", href: "/posts" },
      { path: "/labs", type: "Lab", href: "/labs" },
      { path: "/projects", type: "Project", href: "/projects" },
      { path: "/videos", type: "Video", href: "/videos" },
      { path: "/contacts", type: "Message", href: "/contacts" },
    ];

    Promise.allSettled(sources.map(({ path }) =>
      path === "/contacts" ? api.get(path) : listAll(path),
    ))
      .then((responses) => {
        if (!active) return;
        const failures = responses.filter((response) => response.status === "rejected");
        setRecordsError(failures.length > 0);
        const items = responses.flatMap((response, index) => {
          if (response.status !== "fulfilled") return [];
          const source = sources[index];
          const rows: SourceRecord[] = Array.isArray(response.value.data)
            ? response.value.data
            : [];
          return rows.flatMap((record, rowIndex) => {
            const date = recordDate(record);
            if (!date) return [];
            const id =
              record.$id || record.id || `${source.type.toLowerCase()}-${rowIndex}`;
            return [{
              id,
              title: source.type === "Message"
                ? `Message from ${record.name || "visitor"}`
                : record.title || "Untitled content",
              type: source.type,
              date,
              href: `${source.href}${source.type === "Message" ? "" : `/${id}`}`,
            }];
          });
        });
        setRecords(items.sort((left, right) => right.date.getTime() - left.date.getTime()));
      })
      .catch(() => {
        if (active) setRecordsError(true);
      })
      .finally(() => {
        if (active) setRecordsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const buckets = useMemo(() => buildBuckets(records, range), [records, range]);
  const chart = useMemo(() => toPath(buckets), [buckets]);
  const rangeHasRecords = buckets.some((bucket) => bucket.count > 0);
  const contentStats = [
    { label: "Posts", value: stats.posts, color: "#38bdf8" },
    { label: "Labs", value: stats.labs, color: "#a78bfa" },
    { label: "Projects", value: stats.projects, color: "#34d399" },
    { label: "Videos", value: stats.videos, color: "#f59e0b" },
  ];
  const contentCount = stats.posts + stats.labs + stats.projects + stats.videos;
  let distributionStart = 0;
  const distribution = contentStats.map((item) => {
    const share = contentCount ? (item.value / contentCount) * 100 : 0;
    const stop = distributionStart + share;
    const slice = `${item.color} ${distributionStart}% ${stop}%`;
    distributionStart = stop;
    return { ...item, share, slice };
  });
  const ringStyle = {
    background: contentCount
      ? `conic-gradient(${distribution.map((item) => item.slice).join(", ")})`
      : "conic-gradient(rgba(148, 163, 184, 0.14) 0 100%)",
  } satisfies CSSProperties;
  const latest = records.slice(0, 5);
  const dateText = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(clock ?? new Date(0));
  const timeText = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(clock ?? new Date(0));

  return (
    <div className="space-y-4">
      <section className="dashboard-hero flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="relative z-10 flex min-w-0 items-center gap-4">
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.08] text-cyan-300 sm:flex">
            <ShieldCheck size={27} />
          </div>
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300/80">
              Portfolio workspace
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
              Your portfolio, at a glance
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Manage and publish your work from one secure workspace.
            </p>
          </div>
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-3 rounded-xl border border-white/[0.08] bg-black/15 px-4 py-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-blue-400/10 text-blue-300">
            <Radio size={17} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100">{clock ? timeText : "—"}</p>
            <p className="mt-0.5 text-[10px] text-slate-500">{clock ? dateText : "Local time"}</p>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
      </section>

      {databaseError && (
        <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Database statistics could not be loaded. The dashboard will update when the API connection is restored.
        </div>
      )}

      <section aria-label="Portfolio totals" className="dashboard-stat-grid">
        {loading
          ? Array.from({ length: 5 }).map((_, index) => (
              <StatCardSkeleton key={index} />
            ))
          : statConfig.map((item) => (
              <Card
                key={item.key}
                title={item.title}
                value={stats[item.key]}
                icon={item.icon}
                href={item.href}
                color={item.color}
                emptyMessage={item.empty}
              />
            ))}
      </section>

      <section className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(260px,0.8fr)]">
        <div className="dashboard-panel">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Portfolio insights
              </p>
              <h2 className="mt-1 text-base font-semibold text-white">
                Content overview
              </h2>
            </div>
            <Link href="/analytics" className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200">
              View analytics <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(275px,0.9fr)_minmax(0,1.5fr)]">
            <div className="flex min-w-0 items-center gap-4">
              <div className="dashboard-ring" style={ringStyle}>
                <div className="dashboard-ring-inner">
                  <span className="text-2xl font-semibold text-white">
                    {loading ? "—" : contentCount}
                  </span>
                  <span className="mt-0.5 text-[9px] uppercase tracking-[0.16em] text-slate-500">
                    content items
                  </span>
                </div>
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                {distribution.map((item) => (
                  <div key={item.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2 text-slate-400">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="whitespace-nowrap text-right font-medium tabular-nums text-slate-200">
                      {loading ? "—" : `${item.value} · ${Math.round(item.share)}%`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium text-slate-200">Records by saved date</h3>
                  <p className="mt-1 text-[10px] text-slate-500">Includes drafts where publication status is supported</p>
                </div>
                <div className="flex rounded-lg border border-white/[0.07] bg-black/10 p-0.5" aria-label="Activity date range">
                  {(["7d", "30d", "90d", "all"] as const).map((option) => (
                    <button
                      type="button"
                      key={option}
                      aria-pressed={range === option}
                      onClick={() => setRange(option)}
                      className={`rounded-md px-2 py-1 text-[10px] transition ${
                        range === option ? "bg-blue-500/20 text-blue-200" : "text-slate-500 hover:text-slate-200"
                      }`}
                    >
                      {option === "all" ? "All" : option.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
              {recordsLoading ? (
                <div className="flex h-[165px] items-center justify-center text-xs text-slate-500">Loading saved records…</div>
              ) : recordsError && !records.length ? (
                <div className="flex h-[165px] items-center justify-center text-xs text-amber-300">Activity data is unavailable.</div>
              ) : !rangeHasRecords ? (
                <div className="flex h-[165px] flex-col items-center justify-center gap-1 text-center">
                  <p className="text-xs text-slate-400">No content dates in this period</p>
                  <p className="text-[10px] text-slate-600">Choose a wider range to see recorded activity.</p>
                </div>
              ) : (
                <div className="analytics-chart">
                  <svg viewBox="0 0 576 158" role="img" aria-label={`Content counts by date for ${range === "all" ? "all available dates" : `the last ${range}`}`}>
                    <defs>
                      <linearGradient id="activityFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity=".32" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {[38, 72, 106, 140].map((y) => (
                      <line key={y} className="chart-grid-line" x1="25" x2="550" y1={y} y2={y} />
                    ))}
                    <path d={chart.area} className="chart-area" />
                    <path d={chart.line} className="chart-line" />
                    {chart.points.map((point, index) => (
                      <circle key={index} cx={point.x} cy={point.y} r="3.5" fill="#07111f" stroke="#7dd3fc" strokeWidth="2" />
                    ))}
                  </svg>
                  <div className="mt-1 flex justify-between px-1 text-[9px] text-slate-600">
                    <span>{buckets[0]?.label}</span>
                    <span>{buckets[Math.floor(buckets.length / 2)]?.label}</span>
                    <span>{buckets[buckets.length - 1]?.label}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Shortcuts</p>
              <h2 className="mt-1 text-base font-semibold text-white">Quick actions</h2>
            </div>
            <Zap size={17} className="text-amber-300" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className={`group flex min-h-[58px] items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-gradient-to-r ${action.surface} px-3 py-2.5 transition hover:border-white/[0.15] hover:brightness-110`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-black/20 ${action.accent}`}>
                    <action.icon size={17} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-slate-100">{action.label}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-slate-500">{action.detail}</span>
                  </span>
                </span>
                <Plus size={15} className="shrink-0 text-slate-500 transition group-hover:rotate-90 group-hover:text-white" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(220px,0.8fr)]">
        <div className="dashboard-panel">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Latest records</p>
              <h2 className="mt-1 text-base font-semibold text-white">Recent content</h2>
            </div>
            <Link href="/analytics" className="text-xs font-medium text-cyan-300 hover:text-cyan-200">View all</Link>
          </div>
          {recordsLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => <div key={item} className="h-10 animate-pulse rounded-lg bg-white/[0.035]" />)}
            </div>
          ) : latest.length ? (
            <div className="divide-y divide-white/[0.055]">
              {latest.map((item, index) => {
                const Icon = item.type === "Post"
                  ? FileText
                  : item.type === "Lab"
                    ? FlaskConical
                    : item.type === "Project"
                      ? FolderKanban
                      : item.type === "Video"
                        ? Video
                        : Mail;
                return (
                  <Link key={`${item.type}-${item.id}-${index}`} href={item.href} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.045] text-cyan-300"><Icon size={15} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-slate-200">{item.title}</span>
                      <span className="mt-1 block text-[10px] text-slate-500">{item.type}</span>
                    </span>
                    <time className="shrink-0 text-[10px] text-slate-500" dateTime={item.date.toISOString()}>
                        {clock ? formatTimeAgo(item.date, clock) : "—"}
                    </time>
                    <ArrowRight size={13} className="shrink-0 text-slate-700" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-32 flex-col items-center justify-center text-center">
              <Sparkles size={20} className="text-slate-600" />
              <p className="mt-2 text-xs text-slate-400">{recordsError ? "Latest records could not be loaded." : "No dated records to show yet."}</p>
            </div>
          )}
        </div>

        <div className="dashboard-panel">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Live checks</p>
              <h2 className="mt-1 text-base font-semibold text-white">System health</h2>
            </div>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[10px] text-slate-400">
              {backendStatus === "healthy" && !databaseError
                ? <><Check size={11} className="mr-1 inline text-emerald-300" />API + database healthy</>
                : "Live status"}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <HealthRow label="Frontend" detail="Current dashboard session" status="healthy" />
            <HealthRow
              label="Backend API"
              detail="GET /health"
              status={backendStatus === "checking" ? "unknown" : backendStatus}
            />
            <HealthRow label="Updater" detail="Current workspace session" status="healthy" />
            <HealthRow
              label="Turso database"
              detail="Live statistics query"
              status={loading ? "unknown" : databaseError ? "degraded" : "healthy"}
            />
            <HealthRow label="Cloudinary storage" detail="No storage health endpoint" status="unknown" />
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/[0.025] px-3 py-2.5 text-[10px] leading-4 text-slate-500">
            <CircleHelp size={13} className="mt-0.5 shrink-0 text-slate-600" />
            Storage is marked unknown because the current API does not expose a live provider health check.
          </div>
        </div>
        <div className="dashboard-panel flex flex-col justify-between bg-gradient-to-br from-blue-500/[0.12] via-slate-900/80 to-violet-500/[0.08]">
          <div className="flex items-center gap-3 lg:flex-col lg:items-start">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-400/10 text-blue-300">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Keep your portfolio current</h2>
              <p className="mt-1 text-xs leading-5 text-slate-400">Add a new story, lab, project, or video when you’re ready.</p>
            </div>
          </div>
          <Link href="/posts/new" className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-400">
            Start creating <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
