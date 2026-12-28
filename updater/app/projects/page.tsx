"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Edit, ExternalLink, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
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

interface Project {
  $id: string;
  title: string;
  description: string;
  githubLink?: string;
  liveLink?: string;
  technologies: string[];
  coverImage?: string;
  date: string;
  featured: boolean;
}

const pageSize = 6;

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [technology, setTechnology] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const { refresh } = useStats();
  const { target, deleting, setDeleting, open, close } =
    useDeleteConfirm<Project>();

  const fetchProjects = async () => {
    try {
      const res = await api.get("/projects");
      setProjects(res.data);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitialProjects = async () => {
      try {
        const res = await api.get("/projects");
        if (active) {
          setProjects(res.data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitialProjects();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return projects
      .filter(
        (project) =>
          (!query ||
            project.title.toLowerCase().includes(query) ||
            project.description.toLowerCase().includes(query) ||
            project.technologies.some((item) => item.toLowerCase().includes(query))) &&
          (technology === "all" || project.technologies.includes(technology)),
      )
      .sort((left, right) => {
        if (sort === "title") return left.title.localeCompare(right.title);
        const difference =
          new Date(left.date).getTime() - new Date(right.date).getTime();
        return sort === "newest" ? -difference : difference;
      });
  }, [projects, search, sort, technology]);

  const technologyOptions: SelectOption[] = Array.from(
    new Set(projects.flatMap((project) => project.technologies)),
  )
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ value, label: value }));
  const visibleProjects = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const technologyCount = new Set(
    projects.flatMap((project) => project.technologies),
  ).size;
  const githubCount = projects.filter((project) => project.githubLink).length;
  const liveCount = projects.filter((project) => project.liveLink).length;

  const handleDelete = async () => {
    if (!target) return;
    setDeleting(true);
    try {
      await api.delete(`/projects/${target.$id}`);
      toast("Project deleted");
      close();
      void fetchProjects();
      refresh();
    } catch {
      toast("Failed to delete project", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Showcase your development work, tools, and technical experiments"
        action={{ label: "New Project", href: "/projects/new" }}
      />

      {loadError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Projects could not be loaded from the API. Try again when the backend is available.
        </div>
      )}

      {!loading && projects.length > 0 && (
        <>
          <div className="page-metrics mb-4">
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">All projects</p><p className="mt-2 text-xl font-semibold text-white">{projects.length}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Technologies</p><p className="mt-2 text-xl font-semibold text-cyan-300">{technologyCount}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">GitHub repos</p><p className="mt-2 text-xl font-semibold text-slate-200">{githubCount}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Live demos</p><p className="mt-2 text-xl font-semibold text-slate-200">{liveCount}</p></div>
          </div>
          <ManagementToolbar
            search={search}
            onSearch={(value) => { setSearch(value); setPage(1); }}
            searchPlaceholder="Search projects or technologies..."
            status="all"
            sort={sort}
            onSortChange={(value) => { setSort(value); setPage(1); }}
            group={technology}
            onGroupChange={(value) => { setTechnology(value); setPage(1); }}
            groupLabel="All technologies"
            groupOptions={technologyOptions}
            resultCount={filtered.length}
            totalCount={projects.length}
          />
        </>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : loadError ? (
        <EmptyState title="Projects are unavailable" description="The API request failed. Your saved content has not been changed." />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Add your first project to the portfolio"
          actionLabel="Create Project"
          actionHref="/projects/new"
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" description={`Nothing found for "${search}" with the selected filters.`} />
      ) : (
        <div className="content-grid mt-4">
          {visibleProjects.map((project) => (
            <article
              key={project.$id}
              className="post-card group flex min-h-[330px] min-w-0 flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-emerald-400/30"
            >
              <div className="content-card-media relative shrink-0 overflow-hidden bg-slate-800/80">
                {project.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.coverImage}
                    alt=""
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-500/10 via-slate-900 to-cyan-500/10 text-xs uppercase tracking-[0.2em] text-slate-500">
                    Project
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 truncate text-base font-semibold text-white">{project.title}</h2>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">{project.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.technologies.map((item) => (
                    <span key={item} className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-gray-400">{item}</span>
                  ))}
                </div>
                <div className="mt-3 flex gap-3 text-xs text-gray-500">
                  {project.githubLink && (
                    <a href={project.githubLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-cyan-400">
                      <ExternalLink size={12} /> GitHub
                    </a>
                  )}
                  {project.liveLink && (
                    <a href={project.liveLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-cyan-400">
                      <ExternalLink size={12} /> Live demo
                    </a>
                  )}
                </div>
                <RelativeTime date={project.date} className="mt-3 text-xs text-slate-500" />
                <div className="mt-auto flex justify-end gap-1 border-t border-white/10 pt-3">
                  <Link href={`/projects/${project.$id}`} aria-label={`Edit ${project.title}`} className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-cyan-400">
                    <Edit size={16} />
                  </Link>
                  <button type="button" onClick={() => open(project)} aria-label={`Delete ${project.title}`} className="rounded-lg p-2 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400">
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
        title="Delete project?"
        description={`"${target?.title}" will be permanently removed.`}
        onConfirm={handleDelete}
        onCancel={close}
        loading={deleting}
      />
    </div>
  );
}
