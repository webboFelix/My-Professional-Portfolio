"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api, { listAll } from "@/lib/api";
import { Edit, Eye, EyeOff, Play, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  ManagementToolbar,
  Pagination,
  type SelectOption,
} from "@/components/ui/ManagementControls";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/providers/ToastProvider";
import { useStats } from "@/components/providers/StatsProvider";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { RelativeTime } from "@/components/ui/RelativeTime";

interface Video {
  $id: string;
  title: string;
  slug: string;
  description?: string;
  cloudinaryUrl?: string;
  duration?: number;
  thumbnailUrl?: string;
  tags?: string[];
  date: string;
  published: boolean;
}

const pageSize = 6;

export default function VideosPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [updatingPublication, setUpdatingPublication] = useState<string | null>(null);
  const { toast } = useToast();
  const { refresh } = useStats();
  const { target, deleting, setDeleting, open, close } =
    useDeleteConfirm<Video>();

  const fetchVideos = async () => {
    try {
      const res = await listAll("/videos");
      setVideos(res.data);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitialVideos = async () => {
      try {
        const res = await listAll("/videos");
        if (active) {
          setVideos(res.data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitialVideos();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return videos
      .filter(
        (video) =>
          (!query ||
            video.title.toLowerCase().includes(query) ||
            video.slug.toLowerCase().includes(query)) &&
          (status === "all" ||
            (status === "published" ? video.published : !video.published)) &&
          (tag === "all" || video.tags?.includes(tag)),
      )
      .sort((left, right) => {
        if (sort === "title") return left.title.localeCompare(right.title);
        const difference =
          new Date(left.date).getTime() - new Date(right.date).getTime();
        return sort === "newest" ? -difference : difference;
      });
  }, [search, sort, status, tag, videos]);

  const tagOptions: SelectOption[] = Array.from(
    new Set(videos.flatMap((video) => video.tags || [])),
  )
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ value, label: value }));
  const visibleVideos = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const publishedCount = videos.filter((video) => video.published).length;

  const togglePublish = async (video: Video) => {
    setUpdatingPublication(video.$id);
    try {
      const published = !video.published;
      await api.put(`/videos/${video.$id}`, { published });
      setVideos((current) =>
        current.map((item) =>
          item.$id === video.$id ? { ...item, published } : item,
        ),
      );
      toast(published ? "Video published" : "Video moved to drafts");
      refresh();
    } catch {
      toast("Failed to update publication status", "error");
    } finally {
      setUpdatingPublication(null);
    }
  };

  const handleDelete = async () => {
    if (!target) return;
    setDeleting(true);
    try {
      await api.delete(`/videos/${target.$id}`);
      toast("Video deleted");
      close();
      void fetchVideos();
      refresh();
    } catch {
      toast("Failed to delete video", "error");
    } finally {
      setDeleting(false);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return null;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  return (
    <div>
      <PageHeader
        title="Videos"
        description="Manage video content and its Cloudinary-hosted media"
        action={{ label: "New Video", href: "/videos/new" }}
      />

      {loadError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Videos could not be loaded from the API. Try again when the backend is available.
        </div>
      )}

      {!loading && videos.length > 0 && (
        <>
          <div className="page-metrics mb-4">
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">All videos</p><p className="mt-2 text-xl font-semibold text-white">{videos.length}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Published</p><p className="mt-2 text-xl font-semibold text-emerald-300">{publishedCount}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Drafts</p><p className="mt-2 text-xl font-semibold text-amber-300">{videos.length - publishedCount}</p></div>
          </div>
          <ManagementToolbar
            search={search}
            onSearch={(value) => { setSearch(value); setPage(1); }}
            searchPlaceholder="Search videos..."
            status={status}
            onStatusChange={(value) => { setStatus(value); setPage(1); }}
            statusOptions={[
              { value: "all", label: "All statuses" },
              { value: "published", label: "Published" },
              { value: "draft", label: "Drafts" },
            ]}
            sort={sort}
            onSortChange={(value) => { setSort(value); setPage(1); }}
            group={tag}
            onGroupChange={(value) => { setTag(value); setPage(1); }}
            groupLabel="All tags"
            groupOptions={tagOptions}
            resultCount={filtered.length}
            totalCount={videos.length}
          />
        </>
      )}

      {loading ? (
        <div className="content-grid">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-48 animate-pulse rounded-xl border border-white/5 bg-white/[0.03]" />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState title="Videos are unavailable" description="The API request failed. Your saved content has not been changed." />
      ) : videos.length === 0 ? (
        <EmptyState
          title="No videos yet"
          description="Add a video to your portfolio"
          actionLabel="Create Video"
          actionHref="/videos/new"
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" description={`Nothing found for "${search}" with the selected filters.`} />
      ) : (
        <div className="content-grid mt-4">
          {visibleVideos.map((video) => (
            <article key={video.$id} className="post-card group min-w-0 overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-amber-400/30">
              <div className="content-card-media relative flex items-center justify-center overflow-hidden bg-slate-800/80">
                {video.cloudinaryUrl ? (
                  <video
                    src={video.cloudinaryUrl}
                    poster={video.thumbnailUrl}
                    controls
                    preload="metadata"
                    aria-label={`Preview ${video.title}`}
                    className="h-full w-full object-contain"
                  />
                ) : video.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={video.thumbnailUrl} alt={video.title} className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white/[0.06] text-slate-500"><Play size={24} /></span>
                )}
                {video.duration ? (
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-1 text-[10px] text-white">
                    {formatDuration(video.duration)}
                  </span>
                ) : null}
                <span className="absolute left-2 top-2">
                  <Badge variant={video.published ? "success" : "warning"}>{video.published ? "Published" : "Draft"}</Badge>
                </span>
              </div>
              <div className="flex min-h-[145px] flex-col p-4">
                <h2 className="truncate text-sm font-semibold text-white">{video.title}</h2>
                <p className="mt-1 truncate text-xs text-slate-500">{video.slug}</p>
                {video.description && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-400">{video.description}</p>}
                <RelativeTime date={video.date} className="mt-3 text-[10px] text-slate-500" />
                <div className="mt-auto flex justify-end gap-1 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void togglePublish(video)}
                    disabled={updatingPublication === video.$id}
                    aria-label={video.published ? `Unpublish ${video.title}` : `Publish ${video.title}`}
                    title={video.published ? "Move to drafts" : "Publish"}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-cyan-400/10 hover:text-cyan-300 disabled:opacity-50"
                  >
                    {video.published ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <Link href={`/videos/${video.$id}`} aria-label={`Edit ${video.title}`} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-cyan-400"><Edit size={16} /></Link>
                  <button type="button" onClick={() => open(video)} aria-label={`Delete ${video.title}`} className="rounded-lg p-2 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !loadError && filtered.length > 0 && (
        <Pagination page={page} totalPages={totalPages} totalItems={filtered.length} onPageChange={setPage} />
      )}

      <ConfirmDialog
        open={!!target}
        title="Delete video?"
        description={`"${target?.title}" will be permanently removed from Cloudinary and Turso.`}
        onConfirm={handleDelete}
        onCancel={close}
        loading={deleting}
      />
    </div>
  );
}
