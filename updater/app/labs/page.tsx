"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api, { listAll } from "@/lib/api";
import { Edit, Eye, EyeOff, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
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

interface Lab {
  $id: string;
  title: string;
  slug: string;
  difficulty: string;
  platform: string;
  coverImage?: string;
  date: string;
  published: boolean;
}

const pageSize = 6;

const difficultyColor: Record<
  string,
  "success" | "warning" | "default" | "info"
> = {
  Easy: "success",
  Medium: "info",
  Hard: "warning",
  Insane: "default",
};

export default function LabsPage() {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [updatingPublication, setUpdatingPublication] = useState<string | null>(null);
  const { toast } = useToast();
  const { refresh } = useStats();
  const { target, deleting, setDeleting, open, close } =
    useDeleteConfirm<Lab>();

  const fetchLabs = async () => {
    try {
      const res = await listAll("/labs");
      setLabs(res.data);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitialLabs = async () => {
      try {
        const res = await listAll("/labs");
        if (active) {
          setLabs(res.data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitialLabs();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return labs
      .filter(
        (lab) =>
          (!query ||
            lab.title.toLowerCase().includes(query) ||
            lab.platform.toLowerCase().includes(query)) &&
          (status === "all" ||
            (status === "published" ? lab.published : !lab.published)) &&
          (difficulty === "all" || lab.difficulty === difficulty),
      )
      .sort((left, right) => {
        if (sort === "title") return left.title.localeCompare(right.title);
        const difference =
          new Date(left.date).getTime() - new Date(right.date).getTime();
        return sort === "newest" ? -difference : difference;
      });
  }, [difficulty, labs, search, sort, status]);

  const difficultyOptions: SelectOption[] = Array.from(
    new Set(labs.map((lab) => lab.difficulty).filter(Boolean)),
  )
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ value, label: value }));
  const visibleLabs = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const publishedCount = labs.filter((lab) => lab.published).length;

  const togglePublish = async (lab: Lab) => {
    setUpdatingPublication(lab.$id);
    try {
      const published = !lab.published;
      await api.put(`/labs/${lab.$id}`, { published });
      setLabs((current) =>
        current.map((item) =>
          item.$id === lab.$id ? { ...item, published } : item,
        ),
      );
      toast(published ? "Lab published" : "Lab moved to drafts");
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
      await api.delete(`/labs/${target.$id}`);
      toast("Lab deleted");
      close();
      void fetchLabs();
      refresh();
    } catch {
      toast("Failed to delete lab", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Labs"
        description="Cybersecurity lab walkthroughs, CTF notes, and technical findings"
        action={{ label: "New Lab", href: "/labs/new" }}
      />

      {loadError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Labs could not be loaded from the API. Try again when the backend is available.
        </div>
      )}

      {!loading && labs.length > 0 && (
        <>
          <div className="page-metrics mb-4">
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">All labs</p><p className="mt-2 text-xl font-semibold text-white">{labs.length}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Published</p><p className="mt-2 text-xl font-semibold text-emerald-300">{publishedCount}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Drafts</p><p className="mt-2 text-xl font-semibold text-amber-300">{labs.length - publishedCount}</p></div>
          </div>
          <ManagementToolbar
            search={search}
            onSearch={(value) => { setSearch(value); setPage(1); }}
            searchPlaceholder="Search labs or platforms..."
            status={status}
            onStatusChange={(value) => { setStatus(value); setPage(1); }}
            statusOptions={[
              { value: "all", label: "All statuses" },
              { value: "published", label: "Published" },
              { value: "draft", label: "Drafts" },
            ]}
            sort={sort}
            onSortChange={(value) => { setSort(value); setPage(1); }}
            group={difficulty}
            onGroupChange={(value) => { setDifficulty(value); setPage(1); }}
            groupLabel="All difficulties"
            groupOptions={difficultyOptions}
            resultCount={filtered.length}
            totalCount={labs.length}
          />
        </>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : loadError ? (
        <EmptyState title="Labs are unavailable" description="The API request failed. Your saved content has not been changed." />
      ) : labs.length === 0 ? (
        <EmptyState
          title="No labs yet"
          description="Document your first lab walkthrough"
          actionLabel="Create Lab"
          actionHref="/labs/new"
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" description={`Nothing found for "${search}" with the selected filters.`} />
      ) : (
        <div className="content-grid mt-4">
          {visibleLabs.map((lab) => (
            <article
              key={lab.$id}
              className="post-card group flex min-h-[300px] min-w-0 flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-violet-400/30"
            >
              <div className="content-card-media relative shrink-0 overflow-hidden bg-slate-800/80">
                {lab.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={lab.coverImage}
                    alt=""
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-violet-500/10 via-slate-900 to-fuchsia-500/10 text-xs uppercase tracking-[0.2em] text-slate-500">
                    Lab notes
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-white">{lab.title}</h2>
                    <p className="mt-1 truncate text-sm text-slate-500">{lab.slug}</p>
                  </div>
                  <Badge variant={lab.published ? "success" : "warning"}>
                    {lab.published ? "Published" : "Draft"}
                  </Badge>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                  <Badge variant={difficultyColor[lab.difficulty] || "default"}>{lab.difficulty}</Badge>
                  <span className="text-xs text-slate-500">{lab.platform}</span>
                </div>
                <RelativeTime date={lab.date} className="mt-3 text-xs text-slate-500" />
                <div className="mt-auto flex justify-end gap-1 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void togglePublish(lab)}
                    disabled={updatingPublication === lab.$id}
                    aria-label={lab.published ? `Unpublish ${lab.title}` : `Publish ${lab.title}`}
                    title={lab.published ? "Move to drafts" : "Publish"}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-cyan-400/10 hover:text-cyan-300 disabled:opacity-50"
                  >
                    {lab.published ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <Link
                    href={`/labs/${lab.$id}`}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-cyan-400"
                    aria-label={`Edit ${lab.title}`}
                  >
                    <Edit size={16} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => open(lab)}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
                    aria-label={`Delete ${lab.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !loadError && filtered.length > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      )}

      <ConfirmDialog
        open={!!target}
        title="Delete lab?"
        description={`"${target?.title}" will be permanently removed.`}
        onConfirm={handleDelete}
        onCancel={close}
        loading={deleting}
      />
    </div>
  );
}
