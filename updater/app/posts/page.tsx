"use client";

import { useEffect, useMemo, useState } from "react";
import api, { listAll } from "@/lib/api";
import { Post } from "@/lib/types";
import Link from "next/link";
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

const pageSize = 6;

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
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
    useDeleteConfirm<Post>();

  const fetchPosts = async () => {
    try {
      const res = await listAll("/posts");
      setPosts(res.data);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitialPosts = async () => {
      try {
        const res = await listAll("/posts");
        if (active) {
          setPosts(res.data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadInitialPosts();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return posts
      .filter(
        (post) =>
          (!query ||
            post.title.toLowerCase().includes(query) ||
            post.slug.toLowerCase().includes(query)) &&
          (status === "all" ||
            (status === "published" ? post.published : !post.published)) &&
          (tag === "all" || post.tags.includes(tag)),
      )
      .sort((left, right) => {
        if (sort === "title") return left.title.localeCompare(right.title);
        const difference =
          new Date(left.date).getTime() - new Date(right.date).getTime();
        return sort === "newest" ? -difference : difference;
      });
  }, [posts, search, sort, status, tag]);

  const tagOptions: SelectOption[] = Array.from(
    new Set(posts.flatMap((post) => post.tags)),
  )
    .sort((left, right) => left.localeCompare(right))
    .map((value) => ({ value, label: value }));
  const visiblePosts = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const publishedCount = posts.filter((post) => post.published).length;

  const togglePublish = async (post: Post) => {
    setUpdatingPublication(post.$id);
    try {
      const published = !post.published;
      await api.put(`/posts/${post.$id}`, { published });
      setPosts((current) =>
        current.map((item) =>
          item.$id === post.$id ? { ...item, published } : item,
        ),
      );
      toast(published ? "Post published" : "Post moved to drafts");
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
      await api.delete(`/posts/${target.$id}`);
      toast("Post deleted");
      close();
      void fetchPosts();
      refresh();
    } catch {
      toast("Failed to delete post", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Posts"
        description="Blog posts and writeups for your portfolio"
        action={{ label: "New Post", href: "/posts/new" }}
      />

      {loadError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Posts could not be loaded from the API. Try again when the backend is available.
        </div>
      )}

      {!loading && posts.length > 0 && (
        <>
          <div className="page-metrics mb-4">
            <div className="page-metric">
              <p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">All posts</p>
              <p className="mt-2 text-xl font-semibold text-white">{posts.length}</p>
            </div>
            <div className="page-metric">
              <p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Published</p>
              <p className="mt-2 text-xl font-semibold text-emerald-300">{publishedCount}</p>
            </div>
            <div className="page-metric">
              <p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Drafts</p>
              <p className="mt-2 text-xl font-semibold text-amber-300">{posts.length - publishedCount}</p>
            </div>
          </div>
          <ManagementToolbar
            search={search}
            onSearch={(value) => { setSearch(value); setPage(1); }}
            searchPlaceholder="Search posts..."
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
            totalCount={posts.length}
          />
        </>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : loadError ? (
        <EmptyState
          title="Posts are unavailable"
          description="The API request failed. Your saved content has not been changed."
        />
      ) : posts.length === 0 ? (
        <EmptyState
          title="No posts yet"
          description="Create your first blog post or writeup"
          actionLabel="Create Post"
          actionHref="/posts/new"
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matches"
          description={`Nothing found for "${search}" with the selected filters.`}
        />
      ) : (
        <div className="content-grid mt-4">
          {visiblePosts.map((post) => (
            <article
              key={post.$id}
              className="post-card group flex min-h-[330px] min-w-0 flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-cyan-400/30"
            >
              <div className="content-card-media relative shrink-0 overflow-hidden bg-slate-800/80">
                {post.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.coverImage}
                    alt=""
                    className="block h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-cyan-500/10 via-slate-900 to-blue-500/10 text-xs uppercase tracking-[0.2em] text-slate-500">
                    Write-up
                  </div>
                )}
              </div>
              <div className="post-card-body flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold text-white">{post.title}</h2>
                    <p className="mt-1 truncate text-sm text-slate-500">{post.slug}</p>
                  </div>
                  <Badge variant={post.published ? "success" : "warning"}>
                    {post.published ? "Published" : "Draft"}
                  </Badge>
                </div>
                {post.excerpt && (
                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-400">{post.excerpt}</p>
                )}
                {post.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {post.tags.slice(0, 3).map((postTag) => (
                      <span key={postTag} className="rounded-md bg-white/[0.05] px-2 py-1 text-[10px] text-slate-400">
                        {postTag}
                      </span>
                    ))}
                  </div>
                )}
                <RelativeTime date={post.date} className="mt-3 text-xs text-slate-500" />
                <div className="mt-auto flex justify-end gap-1 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void togglePublish(post)}
                    disabled={updatingPublication === post.$id}
                    aria-label={post.published ? `Unpublish ${post.title}` : `Publish ${post.title}`}
                    title={post.published ? "Move to drafts" : "Publish"}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-cyan-400/10 hover:text-cyan-300 disabled:opacity-50"
                  >
                    {post.published ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <Link
                    href={`/posts/${post.$id}`}
                    aria-label={`Edit ${post.title}`}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-white/5 hover:text-cyan-400"
                  >
                    <Edit size={16} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => open(post)}
                    aria-label={`Delete ${post.title}`}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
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
        title="Delete post?"
        description={`"${target?.title}" will be permanently removed.`}
        onConfirm={handleDelete}
        onCancel={close}
        loading={deleting}
      />
    </div>
  );
}
