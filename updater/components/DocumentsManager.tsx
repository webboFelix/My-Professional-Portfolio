"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Download,
  Eye,
  File,
  FileText,
  Loader2,
  Pencil,
  Presentation,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import api from "@/lib/api";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { EmptyState } from "./ui/EmptyState";
import { PageHeader } from "./ui/PageHeader";
import { useToast } from "./providers/ToastProvider";

interface DocumentRecord {
  id: string;
  title: string;
  originalName: string;
  extension: string;
  mimeType: string;
  size: number;
  url: string;
  downloadUrl: string;
  previewUrl: string;
  description: string;
  uploadedAt: string;
  modifiedAt: string;
}

type Filter = "all" | "md" | "pdf" | "ppt";

const allowedExtensions = new Set(["md", "pdf", "ppt", "pptx"]);
const maxFileSize = (Number(process.env.NEXT_PUBLIC_DOCUMENT_MAX_FILE_SIZE_MB) || 25) * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function documentIcon(extension: string) {
  if (extension === "pdf") return File;
  if (extension === "ppt" || extension === "pptx") return Presentation;
  return FileText;
}

function filterMatches(document: DocumentRecord, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "ppt") return document.extension === "ppt" || document.extension === "pptx";
  return document.extension === filter;
}

async function fetchDocuments() {
  const response = await api.get<DocumentRecord[]>("/upload/documents");
  return response.data;
}

function getRequestErrorMessage(requestError: unknown) {
  return axios.isAxiosError(requestError) && requestError.response?.data?.error
    ? requestError.response.data.error
    : "Unable to load documents.";
}

export default function DocumentsManager() {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<DocumentRecord | null>(null);
  const [deleting, setDeleting] = useState<DocumentRecord | null>(null);
  const [deletingNow, setDeletingNow] = useState(false);
  const [editing, setEditing] = useState<DocumentRecord | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDocuments(await fetchDocuments());
    } catch (requestError: unknown) {
      setError(getRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialDocuments() {
      try {
        const initialDocuments = await fetchDocuments();
        if (active) setDocuments(initialDocuments);
      } catch (requestError: unknown) {
        if (active) setError(getRequestErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitialDocuments();
    return () => {
      active = false;
    };
  }, []);

  const visibleDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return documents.filter(
      (document) =>
        filterMatches(document, filter) &&
        (!query ||
          document.title.toLowerCase().includes(query) ||
          document.description.toLowerCase().includes(query)),
    );
  }, [documents, filter, search]);

  const uploadFiles = async (files: FileList | File[]) => {
    if (uploading) return;
    const queue = Array.from(files);
    if (!queue.length) return;

    const validationErrors = queue.flatMap((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      if (!allowedExtensions.has(extension)) {
        return [`${file.name}: unsupported format. Use .md, .pdf, .ppt or .pptx.`];
      }
      if (file.size > maxFileSize) {
        return [`${file.name}: exceeds the ${formatSize(maxFileSize)} upload limit.`];
      }
      return [];
    });
    if (validationErrors.length) {
      setError(validationErrors.join(" "));
      return;
    }

    setUploading(true);
    setError("");
    let uploaded = 0;
    const failed: string[] = [];
    const controller = new AbortController();
    uploadControllerRef.current = controller;

    try {
      for (const file of queue) {
        setCurrentFile(file.name);
        setProgress(0);
        const data = new FormData();
        data.append("file", file);
        try {
          await api.post("/upload/documents", data, {
            signal: controller.signal,
            timeout: 180000,
            onUploadProgress: (event) => {
              const total = event.total || file.size;
              setProgress(Math.min(100, Math.round((event.loaded / total) * 100)));
            },
          });
          uploaded += 1;
        } catch (requestError: unknown) {
          if (controller.signal.aborted) break;
          const message =
            axios.isAxiosError(requestError) && requestError.response?.data?.error
              ? requestError.response.data.error
              : "Upload failed.";
          failed.push(`${file.name}: ${message}`);
        }
      }
    } finally {
      uploadControllerRef.current = null;
      setUploading(false);
      setCurrentFile("");
      setProgress(0);
      if (uploaded) {
        toast(`${uploaded} document${uploaded === 1 ? "" : "s"} uploaded`);
        await loadDocuments();
      }
      if (failed.length) setError(failed.join(" "));
      else if (controller.signal.aborted) setError("Upload cancelled.");
    }
  };

  const deleteDocument = async () => {
    if (!deleting) return;
    setDeletingNow(true);
    try {
      await api.delete(`/upload/documents/${encodeURIComponent(deleting.id)}`);
      setDocuments((current) => current.filter((item) => item.id !== deleting.id));
      toast("Document deleted");
      if (viewing?.id === deleting.id) setViewing(null);
      setDeleting(null);
    } catch (requestError: unknown) {
      const message =
        axios.isAxiosError(requestError) && requestError.response?.data?.error
          ? requestError.response.data.error
          : "Unable to delete document.";
      toast(message, "error");
    } finally {
      setDeletingNow(false);
    }
  };

  const saveDocumentDetails = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const response = await api.put<DocumentRecord>(
        `/upload/documents/${encodeURIComponent(editing.id)}`,
        { title: editTitle, description: editDescription },
      );
      setDocuments((current) =>
        current.map((item) => (item.id === editing.id ? response.data : item)),
      );
      setEditing(null);
      toast("Document details updated");
    } catch (requestError: unknown) {
      const message =
        axios.isAxiosError(requestError) && requestError.response?.data?.error
          ? requestError.response.data.error
          : "Unable to update document details.";
      toast(message, "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const filterOptions: { value: Filter; label: string }[] = [
    { value: "all", label: "All documents" },
    { value: "md", label: "Markdown" },
    { value: "pdf", label: "PDF" },
    { value: "ppt", label: "PowerPoint" },
  ];

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Upload, preview, download and manage Markdown, PDF and PowerPoint files."
      />

      <section
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void uploadFiles(event.dataTransfer.files);
        }}
        className={`mb-7 rounded-2xl border border-dashed p-6 text-center transition sm:p-8 ${
          dragging
            ? "border-cyan-400 bg-cyan-500/10"
            : "border-white/15 bg-white/[0.02] hover:border-cyan-500/40"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".md,.pdf,.ppt,.pptx"
          className="hidden"
          disabled={uploading}
          onChange={(event) => {
            if (event.target.files) void uploadFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="mx-auto flex max-w-xl flex-col items-center">
          {uploading ? (
            <Loader2 className="mb-3 animate-spin text-cyan-400" size={30} />
          ) : (
            <Upload className="mb-3 text-cyan-400" size={30} />
          )}
          <p className="font-semibold text-white">
            {uploading ? `Uploading ${currentFile}` : "Drop documents here"}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            .md, .pdf, .ppt and .pptx · {formatSize(maxFileSize)} maximum each
          </p>
          {uploading ? (
            <div className="mt-4 flex w-full items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="w-10 text-right text-xs text-gray-400">
                {progress}%
              </span>
              <button
                type="button"
                onClick={() => uploadControllerRef.current?.abort()}
                className="rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-4 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Select files
            </button>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-500/20 bg-red-950/30 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title or description..."
            className="control-input w-full pl-10"
          />
        </label>
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
          className="control-input sm:w-52"
          aria-label="Filter by document type"
        >
          {filterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-20 text-sm text-gray-400">
          <Loader2 size={20} className="animate-spin text-cyan-400" />
          Loading documents...
        </div>
      ) : visibleDocuments.length === 0 ? (
        <EmptyState
          title={documents.length ? "No matching documents" : "No documents yet"}
          description={
            documents.length
              ? "Try a different search or document type."
              : "Upload your first Markdown, PDF or PowerPoint document above."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleDocuments.map((document) => {
            const Icon = documentIcon(document.extension);
            return (
              <article
                key={document.id}
                className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 shadow-lg shadow-black/10"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                    <Icon size={21} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold text-white" title={document.title}>
                      {document.title}
                    </h2>
                    <p className="mt-1 text-xs uppercase tracking-wide text-cyan-300">
                      {document.extension === "ppt" || document.extension === "pptx"
                        ? "PowerPoint"
                        : document.extension.toUpperCase()}
                      {" · "}{formatSize(document.size)}
                    </p>
                  </div>
                </div>
                {document.description && (
                  <p className="mt-4 line-clamp-2 text-sm text-gray-400">
                    {document.description}
                  </p>
                )}
                <dl className="mt-4 space-y-1 text-xs text-gray-500">
                  <div className="flex justify-between gap-2">
                    <dt>Uploaded</dt>
                    <dd>{formatDate(document.uploadedAt)}</dd>
                  </div>
                  {document.modifiedAt !== document.uploadedAt && (
                    <div className="flex justify-between gap-2">
                      <dt>Modified</dt>
                      <dd>{formatDate(document.modifiedAt)}</dd>
                    </div>
                  )}
                  <div className="truncate text-gray-600" title={document.originalName}>
                    {document.originalName}
                  </div>
                </dl>
                <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
                  <button
                    type="button"
                    onClick={() => setViewing(document)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Eye size={14} /> View
                  </button>
                  <a
                    href={document.downloadUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-white/10"
                  >
                    <Download size={14} /> Download
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(document);
                      setEditTitle(document.title);
                      setEditDescription(document.description);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-gray-300 hover:bg-white/10"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(document)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6">
          <section className="flex h-full max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1320] shadow-2xl">
            <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-white">{viewing.title}</h2>
                <p className="text-xs text-gray-500">{viewing.originalName}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={viewing.downloadUrl}
                  className="rounded-lg bg-cyan-500/10 p-2 text-cyan-300 hover:bg-cyan-500/20"
                  aria-label="Download original document"
                >
                  <Download size={18} />
                </a>
                <button
                  type="button"
                  onClick={() => setViewing(null)}
                  className="rounded-lg bg-white/5 p-2 text-gray-300 hover:bg-white/10"
                  aria-label="Close preview"
                >
                  <X size={18} />
                </button>
              </div>
            </header>
            <iframe
              title={`Preview of ${viewing.title}`}
              src={`${viewing.previewUrl}#toolbar=1&navpanes=1&view=FitH`}
              allowFullScreen
              className="min-h-0 flex-1 bg-white"
            />
          </section>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={(event) => void saveDocumentDetails(event)}
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0d1320] p-6 shadow-2xl"
          >
            <h2 className="text-lg font-semibold text-white">Edit document details</h2>
            <label className="mt-5 block text-sm text-gray-300">
              Title
              <input
                autoFocus
                required
                maxLength={256}
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
                className="control-input mt-2 w-full"
              />
            </label>
            <label className="mt-4 block text-sm text-gray-300">
              Description
              <textarea
                maxLength={2000}
                rows={4}
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                className="control-input mt-2 w-full resize-y"
              />
            </label>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
              >
                {savingEdit ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete document?"
        description={`This permanently removes ${
          deleting?.originalName || "the document"
        } and its generated preview from Cloudinary.`}
        onConfirm={() => void deleteDocument()}
        onCancel={() => !deletingNow && setDeleting(null)}
        loading={deletingNow}
      />
    </div>
  );
}
