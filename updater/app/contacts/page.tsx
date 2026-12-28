"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Mail, Trash2, Check } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import {
  ManagementToolbar,
  Pagination,
} from "@/components/ui/ManagementControls";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";
import { useStats } from "@/components/providers/StatsProvider";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { RelativeTime } from "@/components/ui/RelativeTime";

interface Contact {
  $id: string;
  name: string;
  email: string;
  message: string;
  date: string;
  read: boolean;
}

const pageSize = 6;

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const { refresh } = useStats();
  const { target, deleting, setDeleting, open, close } =
    useDeleteConfirm<Contact>();

  const fetchContacts = async () => {
    try {
      const res = await api.get("/contacts");
      setContacts(res.data);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitialContacts = async () => {
      try {
        const res = await api.get("/contacts");
        if (active) {
          setContacts(res.data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadInitialContacts();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return contacts
      .filter(
        (contact) =>
          (!query ||
            contact.name.toLowerCase().includes(query) ||
            contact.email.toLowerCase().includes(query) ||
            contact.message.toLowerCase().includes(query)) &&
          (status === "all" ||
            (status === "unread" ? !contact.read : contact.read)),
      )
      .sort((left, right) => {
        const difference =
          new Date(left.date).getTime() - new Date(right.date).getTime();
        return sort === "newest" ? -difference : difference;
      });
  }, [contacts, search, sort, status]);

  const unread = contacts.filter((contact) => !contact.read).length;
  const visibleContacts = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/contacts/${id}/read`);
      toast("Marked as read");
      void fetchContacts();
      refresh();
    } catch {
      toast("Failed to update message", "error");
    }
  };

  const handleDelete = async () => {
    if (!target) return;
    setDeleting(true);
    try {
      await api.delete(`/contacts/${target.$id}`);
      toast("Message deleted");
      close();
      void fetchContacts();
      refresh();
    } catch {
      toast("Failed to delete message", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Messages"
        description="Contact form submissions from your portfolio"
      />

      {loadError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Messages could not be loaded from the API. Try again when the backend is available.
        </div>
      )}

      {!loading && contacts.length > 0 && (
        <>
          <div className="page-metrics mb-4">
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">All messages</p><p className="mt-2 text-xl font-semibold text-white">{contacts.length}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Unread</p><p className="mt-2 text-xl font-semibold text-cyan-300">{unread}</p></div>
            <div className="page-metric"><p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">Read</p><p className="mt-2 text-xl font-semibold text-slate-200">{contacts.length - unread}</p></div>
          </div>
          <ManagementToolbar
            search={search}
            onSearch={(value) => { setSearch(value); setPage(1); }}
            searchPlaceholder="Search sender, email, or message..."
            status={status}
            onStatusChange={(value) => { setStatus(value); setPage(1); }}
            statusOptions={[
              { value: "all", label: "All messages" },
              { value: "unread", label: "Unread" },
              { value: "read", label: "Read" },
            ]}
            sort={sort}
            onSortChange={(value) => { setSort(value); setPage(1); }}
            resultCount={filtered.length}
            totalCount={contacts.length}
          />
        </>
      )}

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : loadError ? (
        <EmptyState title="Messages are unavailable" description="The API request failed. Your saved messages have not been changed." />
      ) : contacts.length === 0 ? (
        <EmptyState
          title="No messages yet"
          description="Messages from your portfolio contact form will appear here"
        />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" description={`Nothing found for "${search}" with the selected filters.`} />
      ) : (
        <div className="mt-4 space-y-3">
          {visibleContacts.map((contact) => (
            <article
              key={contact.$id}
              className={`rounded-xl border p-4 transition sm:p-5 ${
                contact.read
                  ? "border-white/[0.07] bg-slate-900/55"
                  : "border-cyan-500/20 bg-cyan-500/[0.035]"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5">
                      <Mail size={16} className="text-gray-400" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-white">{contact.name}</h2>
                      <a href={`mailto:${contact.email}`} className="break-all text-sm text-cyan-400 hover:underline">
                        {contact.email}
                      </a>
                    </div>
                    {!contact.read && <Badge variant="info">Unread</Badge>}
                  </div>
                  <RelativeTime date={contact.date} className="mt-2 text-xs text-gray-500" />
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                    {contact.message}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  {!contact.read && (
                    <Button
                      variant="secondary"
                      onClick={() => markAsRead(contact.$id)}
                      className="!px-3 !py-1.5 text-xs"
                    >
                      <Check size={14} />
                      <span className="hidden sm:inline">Mark read</span>
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => open(contact)}
                    aria-label={`Delete message from ${contact.name}`}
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
        title="Delete message?"
        description={`Message from "${target?.name}" will be permanently removed.`}
        onConfirm={handleDelete}
        onCancel={close}
        loading={deleting}
      />
    </div>
  );
}
