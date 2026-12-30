"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileText,
  Info,
  LoaderCircle,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Tag,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import api from "@/lib/api";
import type {
  CheatsheetDisciplineSummary,
  CheatsheetKind,
} from "@/lib/cheatsheets";
import { useToast } from "@/components/providers/ToastProvider";

const maxMarkdownBytes = 10 * 1024 * 1024;
const previewCharacterLimit = 1800;
const contentKinds: { value: CheatsheetKind; label: string }[] = [
  { value: "command", label: "Commands" },
  { value: "topic", label: "Guide" },
  { value: "procedure", label: "Procedure" },
  { value: "tool", label: "Tool" },
  { value: "configuration", label: "Configuration" },
  { value: "tutorial", label: "Tutorial" },
  { value: "learning_path", label: "Learning path" },
];

interface MarkdownUploadResult {
  path: string;
  status: string;
  version?: string;
  error?: string;
}

interface MarkdownUploadReport {
  dryRun: boolean;
  discovered: number;
  unchanged: number;
  wouldCreate: number;
  wouldUpdate: number;
  uploaded: number;
  failed: number;
  results: MarkdownUploadResult[];
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<unknown>(error)) {
    const data = error.response?.data;
    if (
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof data.error === "string"
    ) {
      return data.error;
    }
  }
  return error instanceof Error ? error.message : fallback;
}

function fieldClassName() {
  return "mt-1.5 w-full rounded-lg border border-cyan-300/20 bg-[#020b16] px-3 py-2 text-xs text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60";
}

export default function UploadCheatsheetMarkdownPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [disciplines, setDisciplines] = useState<CheatsheetDisciplineSummary[]>([]);
  const [disciplineSlug, setDisciplineSlug] = useState("");
  const [subdiscipline, setSubdiscipline] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CheatsheetKind>("command");
  const [difficulty, setDifficulty] = useState("Beginner");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [published, setPublished] = useState(false);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingDisciplines, setLoadingDisciplines] = useState(true);
  const [canConfirmUpload, setCanConfirmUpload] = useState(false);
  const [report, setReport] = useState<MarkdownUploadReport | null>(null);
  const [error, setError] = useState("");

  const selectedDiscipline = useMemo(
    () => disciplines.find((discipline) => discipline.slug === disciplineSlug),
    [disciplines, disciplineSlug],
  );
  const subdisciplines = selectedDiscipline?.technologies ?? [];
  const previewLines = useMemo(
    () => markdown.slice(0, previewCharacterLimit).split(/\r?\n/).slice(0, 9),
    [markdown],
  );

  useEffect(() => {
    let active = true;
    void api
      .get<CheatsheetDisciplineSummary[]>("/cheatsheets/admin")
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new TypeError("The discipline list response must be an array.");
        }
        if (!active) return;
        setDisciplines(response.data);
        const firstDiscipline = response.data[0];
        if (firstDiscipline) {
          setDisciplineSlug(firstDiscipline.slug);
          setSubdiscipline(firstDiscipline.technologies[0] ?? "General");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(getErrorMessage(cause, "Published disciplines could not be loaded."));
        }
      })
      .finally(() => {
        if (active) setLoadingDisciplines(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!fileUrl) return;
    return () => URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  const invalidatePreview = () => {
    setCanConfirmUpload(false);
    setReport(null);
    setError("");
  };

  const chooseFile = async (selectedFile?: File) => {
    invalidatePreview();
    if (!selectedFile) return;
    setFile(null);
    setFileUrl("");
    setMarkdown("");
    if (!selectedFile.name.toLowerCase().endsWith(".md")) {
      setError("Choose a Markdown file with a .md extension.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (selectedFile.size > maxMarkdownBytes) {
      setError("Markdown files must be no larger than 10 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    try {
      const content = new TextDecoder("utf-8", { fatal: true }).decode(
        await selectedFile.arrayBuffer(),
      );
      setFile(selectedFile);
      setFileUrl(URL.createObjectURL(selectedFile));
      setMarkdown(content);
      const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim();
      setTitle(heading || selectedFile.name.replace(/\.md$/i, "").replaceAll("-", " "));
    } catch {
      setError("The Markdown file could not be read as UTF-8 text.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const addTag = () => {
    const nextTag = tagDraft.trim();
    if (!nextTag) return;
    if (tags.some((tag) => tag.toLowerCase() === nextTag.toLowerCase())) {
      setTagDraft("");
      return;
    }
    setTags((current) => [...current, nextTag]);
    setTagDraft("");
    invalidatePreview();
  };

  const buildFormData = (dryRun: boolean) => {
    if (!file) throw new Error("Choose a Markdown file first.");
    if (!disciplineSlug || !subdiscipline) {
      throw new Error("Choose a discipline and subdiscipline first.");
    }
    if (!title.trim() || !description.trim()) {
      throw new Error("Enter a title and description before uploading.");
    }
    const body = new FormData();
    body.append("markdown", file);
    body.append("discipline", disciplineSlug);
    body.append("subdiscipline", subdiscipline);
    body.append("title", title.trim());
    body.append("description", description.trim());
    body.append("category", category);
    body.append("difficulty", difficulty);
    body.append("tags", JSON.stringify(tags));
    body.append("published", String(published));
    body.append("updateExisting", String(updateExisting));
    body.append("dryRun", String(dryRun));
    if (!dryRun) body.append("confirmation", "SYNC");
    return body;
  };

  const previewUpload = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await api.post<MarkdownUploadReport>(
        "/cheatsheets/admin/upload",
        buildFormData(true),
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      setReport(response.data);
      const hasChanges = response.data.wouldCreate + response.data.wouldUpdate > 0;
      setCanConfirmUpload(response.data.failed === 0 && hasChanges);
      if (response.data.failed > 0) {
        toast("Preview found an issue. Review the report before uploading.", "error");
      } else if (hasChanges) {
        toast("Preview ready. Confirm to upload this file to Cloudinary.");
      } else {
        toast("This file is already up to date.");
      }
    } catch (cause) {
      const message = getErrorMessage(cause, "Markdown preview failed.");
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const confirmUpload = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await api.post<MarkdownUploadReport>(
        "/cheatsheets/admin/upload",
        buildFormData(false),
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      setReport(response.data);
      setCanConfirmUpload(false);
      toast(
        `Upload complete: ${response.data.uploaded} uploaded, ${response.data.failed} failed.`,
        response.data.failed ? "error" : "success",
      );
    } catch (cause) {
      const message = getErrorMessage(cause, "Markdown upload failed.");
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  };

  const clearForm = () => {
    setFile(null);
    setFileUrl("");
    setMarkdown("");
    setTitle("");
    setDescription("");
    setCategory("command");
    setDifficulty("Beginner");
    setTags([]);
    setTagDraft("");
    setPublished(false);
    setUpdateExisting(false);
    setCanConfirmUpload(false);
    setReport(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <main className="mx-auto max-w-[1320px] pb-5 pt-2">
      <div className="overflow-hidden rounded-xl border border-cyan-400/50 bg-[#020914]/95 shadow-[0_0_34px_rgba(0,205,255,0.12)]">
        <header className="flex min-h-[3.55rem] items-center justify-between gap-3 border-b border-cyan-300/25 bg-gradient-to-r from-cyan-400/[0.07] to-transparent px-4 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-cyan-300 text-slate-950 shadow-[0_0_18px_rgba(0,220,255,0.35)]">
              <CloudUpload size={23} strokeWidth={2.5} />
            </span>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-100 sm:text-base">
                Upload Markdown File
              </h1>
              <p className="truncate text-[10px] text-slate-400 sm:text-[11px]">
                Add a comprehensive cheatsheet, tutorial, or guide in Markdown format
              </p>
            </div>
          </div>
          <Link
            href="/cheatsheets"
            className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-cyan-200/20 bg-black/20 px-2.5 text-[10px] font-semibold text-slate-200 transition hover:border-cyan-200/50 hover:text-cyan-100 sm:px-3"
          >
            <BookOpen size={12} />
            Back to Cheatsheets
          </Link>
        </header>

        <div className="grid gap-3 p-3 lg:grid-cols-2">
          <div className="space-y-3">
            <section>
              <h2 className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-200">
                <CloudUpload size={14} className="text-cyan-300" />
                Select Markdown File <span className="text-rose-400">*</span>
              </h2>
              <label
                htmlFor="markdown-upload-file"
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  void chooseFile(event.dataTransfer.files[0]);
                }}
                className={`flex min-h-[9.2rem] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-3 text-center transition ${
                  dragging
                    ? "border-cyan-200 bg-cyan-300/10 shadow-[0_0_22px_rgba(0,205,255,0.16)]"
                    : "border-cyan-300/55 bg-[radial-gradient(ellipse_at_center,rgba(0,183,255,0.08),rgba(2,11,22,0.72)_68%)] hover:bg-cyan-300/[0.06]"
                }`}
              >
                <CloudUpload size={42} className="mb-1 text-cyan-400 drop-shadow-[0_0_8px_rgba(0,205,255,0.6)]" />
                <span className="text-xs font-semibold text-slate-200">
                  {file ? file.name : "Drag and drop your .md file here"}
                </span>
                <span className="my-1 text-[10px] text-slate-500">or</span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-300 px-3 py-1.5 text-[10px] font-bold text-slate-950 hover:bg-cyan-200">
                  <FileText size={12} />
                  Choose File
                </span>
                <span className="mt-1.5 text-[9px] text-slate-400">
                  Supported format: .md&nbsp; | &nbsp;Max size: 10 MB
                </span>
                <input
                  ref={fileInputRef}
                  id="markdown-upload-file"
                  type="file"
                  accept=".md,text/markdown"
                  aria-label="Select Markdown file"
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => void chooseFile(event.currentTarget.files?.[0])}
                />
              </label>
            </section>

            <section className="rounded-xl border border-cyan-300/20 bg-[#06111f]/70 p-3">
              <h2 className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-200">
                <Info size={14} className="text-cyan-300" />
                File Information
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="min-w-0 text-[10px] font-medium text-slate-300">
                  <span className="flex items-center gap-1">
                    <BookOpen size={12} className="text-cyan-300" />
                    Discipline <span className="text-rose-400">*</span>
                  </span>
                  <select
                    value={disciplineSlug}
                    disabled={busy || loadingDisciplines || disciplines.length === 0}
                    onChange={(event) => {
                      const nextSlug = event.target.value;
                      const nextDiscipline = disciplines.find((item) => item.slug === nextSlug);
                      setDisciplineSlug(nextSlug);
                      setSubdiscipline(nextDiscipline?.technologies[0] ?? "General");
                      invalidatePreview();
                    }}
                    className={fieldClassName()}
                  >
                    {disciplines.length === 0 && <option value="">No disciplines available</option>}
                    {disciplines.map((discipline) => (
                      <option key={discipline.id} value={discipline.slug}>
                        {discipline.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0 text-[10px] font-medium text-slate-300">
                  <span className="flex items-center gap-1">
                    <Zap size={12} className="text-cyan-300" />
                    Subdiscipline <span className="text-rose-400">*</span>
                  </span>
                  <select
                    value={subdiscipline}
                    disabled={busy || loadingDisciplines}
                    onChange={(event) => {
                      setSubdiscipline(event.target.value);
                      invalidatePreview();
                    }}
                    className={fieldClassName()}
                  >
                    {subdisciplines.length === 0 && <option value="General">General</option>}
                    {subdisciplines.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="mt-2 block text-[10px] font-medium text-slate-300">
                <span className="flex items-center gap-1">
                  <Tag size={12} className="text-cyan-300" />
                  Title <span className="text-rose-400">*</span>
                </span>
                <input
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    invalidatePreview();
                  }}
                  placeholder="e.g. Nmap – Network Scanning and Enumeration"
                  className={fieldClassName()}
                  disabled={busy}
                />
              </label>

              <label className="mt-2 block text-[10px] font-medium text-slate-300">
                Description
                <textarea
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    invalidatePreview();
                  }}
                  placeholder="Summarize what this reference covers."
                  rows={2}
                  className={`${fieldClassName()} resize-y`}
                  disabled={busy}
                />
              </label>
            </section>
          </div>

          <div className="space-y-3">
            <section className="overflow-hidden rounded-xl border border-cyan-300/25 bg-[#030d19]">
              <div className="flex h-8 items-center justify-between border-b border-cyan-300/15 px-3">
                <h2 className="flex items-center gap-2 text-[11px] font-semibold text-cyan-300">
                  <Zap size={14} fill="currentColor" />
                  File Preview
                </h2>
                {file && fileUrl && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-200/20 px-2 py-1 text-[9px] font-medium text-slate-300 transition hover:border-cyan-200/40 hover:text-cyan-100"
                  >
                    View Full Content <ExternalLink size={10} />
                  </a>
                )}
              </div>
              <div className="h-[9.1rem] overflow-auto py-2 font-mono text-[10px] leading-[1.35rem]">
                {file ? (
                  <div className="min-w-max">
                    {previewLines.map((line, index) => (
                      <div key={`${index}-${line}`} className="flex min-h-[1.35rem]">
                        <span className="w-8 shrink-0 select-none pr-2 text-right text-slate-600">
                          {index + 1}
                        </span>
                        <span className="whitespace-pre text-cyan-100/90">{line || " "}</span>
                      </div>
                    ))}
                    {markdown.length > previewCharacterLimit && (
                      <p className="ml-10 mt-1 text-[9px] text-slate-500">
                        Preview shortened; use “View Full Content” to inspect the file.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="px-4 py-6 text-center font-sans text-[10px] text-slate-500">
                    Select a Markdown file to preview it here.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-cyan-300/25 bg-[#06111f]/75 p-3">
              <h2 className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-cyan-300">
                <Settings2 size={14} />
                Metadata &amp; Options
              </h2>

              <div>
                <p className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-slate-300">
                  <Tag size={12} className="text-cyan-300" /> Tags
                </p>
                <div className="flex min-h-8 flex-wrap items-center gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-blue-400/25 bg-blue-500/15 px-2 py-1 text-[9px] font-semibold text-cyan-100"
                    >
                      {tag}
                      <button
                        type="button"
                        aria-label={`Remove ${tag} tag`}
                        onClick={() => {
                          setTags((current) => current.filter((item) => item !== tag));
                          invalidatePreview();
                        }}
                        className="text-cyan-100/70 hover:text-white"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      addTag();
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      aria-label="New tag"
                      value={tagDraft}
                      onChange={(event) => setTagDraft(event.target.value)}
                      placeholder="Add tag"
                      disabled={busy}
                      className="w-20 rounded-md border border-white/10 bg-black/20 px-2 py-1 text-[9px] text-slate-100 outline-none focus:border-cyan-300/40"
                    />
                    <button
                      type="submit"
                      disabled={busy || !tagDraft.trim()}
                      className="inline-flex items-center gap-1 rounded-md border border-cyan-300/40 px-2 py-1 text-[9px] font-semibold text-cyan-200 transition hover:bg-cyan-300/10 disabled:opacity-40"
                    >
                      <Plus size={10} /> Add Tag
                    </button>
                  </form>
                </div>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className="text-[10px] font-medium text-slate-300">
                  Content Type
                  <select
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value as CheatsheetKind);
                      invalidatePreview();
                    }}
                    disabled={busy}
                    className={fieldClassName()}
                  >
                    {contentKinds.map((kind) => (
                      <option key={kind.value} value={kind.value}>{kind.label}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[10px] font-medium text-slate-300">
                  Difficulty
                  <select
                    value={difficulty}
                    onChange={(event) => {
                      setDifficulty(event.target.value);
                      invalidatePreview();
                    }}
                    disabled={busy}
                    className={fieldClassName()}
                  >
                    {["Beginner", "Intermediate", "Advanced"].map((level) => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <fieldset className="flex items-center gap-3">
                  <legend className="mb-1 text-[10px] font-medium text-slate-300">
                    Status
                  </legend>
                  <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-400">
                    <input
                      type="radio"
                      name="markdown-status"
                      checked={!published}
                      disabled={busy}
                      onChange={() => {
                        setPublished(false);
                        invalidatePreview();
                      }}
                      className="accent-cyan-400"
                    />
                    Draft
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-300">
                    <input
                      type="radio"
                      name="markdown-status"
                      checked={published}
                      disabled={busy}
                      onChange={() => {
                        setPublished(true);
                        invalidatePreview();
                      }}
                      className="accent-cyan-400"
                    />
                    Publish
                  </label>
                </fieldset>
                <label className="flex max-w-[13rem] items-center gap-2 text-[10px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={updateExisting}
                    disabled={busy}
                    onChange={(event) => {
                      setUpdateExisting(event.target.checked);
                      invalidatePreview();
                    }}
                    className="peer sr-only"
                  />
                  <span className="relative h-5 w-9 shrink-0 rounded-full bg-slate-700 transition peer-checked:bg-cyan-500/70 after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-slate-200 after:transition peer-checked:after:translate-x-4 peer-checked:after:bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-cyan-300/50" />
                  <span>
                    <span className="flex items-center gap-1 font-semibold">
                      <RefreshCw size={11} /> Update Existing
                    </span>
                    <span className="block text-[8px] text-slate-500">
                      Replace content with the same discipline and filename
                    </span>
                  </span>
                </label>
              </div>
            </section>
          </div>
        </div>

        <div className="grid gap-2 border-t border-cyan-300/15 p-3 md:grid-cols-[1.2fr_0.8fr_1fr]">
          <section className="rounded-lg border border-cyan-300/15 bg-[#06111f]/60 p-2.5">
            <h2 className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-cyan-300">
              <Info size={13} /> Important Information
            </h2>
            <ul className="space-y-1 text-[9px] leading-4 text-slate-300">
              <li className="flex gap-1.5"><ShieldCheck size={11} className="mt-0.5 shrink-0 text-emerald-400" /> Upload reviewed, accurate Markdown content.</li>
              <li className="flex gap-1.5"><ShieldCheck size={11} className="mt-0.5 shrink-0 text-emerald-400" /> File slug must match the selected discipline metadata.</li>
              <li className="flex gap-1.5"><ShieldCheck size={11} className="mt-0.5 shrink-0 text-emerald-400" /> Uploads are versioned and linked to the catalog record.</li>
            </ul>
          </section>
          <section className="rounded-lg border border-cyan-300/15 bg-[#06111f]/60 p-2.5">
            <h2 className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-cyan-300">
              <Zap size={13} /> Supported Features
            </h2>
            <ul className="space-y-1 text-[9px] leading-4 text-slate-300">
              <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 shrink-0 text-emerald-400" /> Markdown with code examples</li>
              <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 shrink-0 text-emerald-400" /> Draft and published status</li>
              <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 shrink-0 text-emerald-400" /> Tags and searchable metadata</li>
            </ul>
          </section>
          <section className="flex flex-col justify-end gap-2 rounded-lg border border-cyan-300/15 bg-[#06111f]/60 p-2.5">
            {error && (
              <p className="flex items-start gap-1.5 text-[10px] leading-4 text-rose-200" role="alert">
                <AlertCircle size={12} className="mt-0.5 shrink-0" />
                {error}
              </p>
            )}
            {report && (
              <div className="text-[9px] leading-4 text-slate-300" role="status">
                {report.dryRun ? "Preview" : "Upload"}: {report.wouldCreate} new,{" "}
                {report.wouldUpdate} updates, {report.unchanged} unchanged,{" "}
                {report.failed} failed.
                {report.results.map((result) => (
                  <p key={`${result.path}-${result.status}`} className={result.error ? "text-rose-200" : "text-emerald-300"}>
                    {result.path}: {result.error || result.status}
                  </p>
                ))}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={clearForm}
                disabled={busy}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-rose-300/30 hover:text-rose-200 disabled:opacity-50"
              >
                <Trash2 size={12} /> Clear Form
              </button>
              <button
                type="button"
                onClick={() => void (canConfirmUpload ? confirmUpload() : previewUpload())}
                disabled={
                  busy ||
                  loadingDisciplines ||
                  !file ||
                  !disciplineSlug ||
                  !subdiscipline ||
                  !title.trim() ||
                  !description.trim()
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cyan-300 px-3 text-[10px] font-bold text-slate-950 shadow-[0_0_14px_rgba(0,211,255,0.18)] transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : canConfirmUpload ? (
                  <CloudUpload size={13} />
                ) : (
                  <CloudUpload size={13} />
                )}
                {busy
                  ? "Processing…"
                  : canConfirmUpload
                    ? "Confirm Upload"
                    : "Upload File"}
              </button>
            </div>
            {canConfirmUpload && (
              <p className="text-right text-[9px] text-cyan-200">
                Preview is valid. Confirm to upload the file to Cloudinary.
              </p>
            )}
          </section>
        </div>
      </div>
      {loadingDisciplines && (
        <p className="mt-2 flex items-center gap-2 text-[10px] text-slate-500" role="status">
          <LoaderCircle size={12} className="animate-spin" />
          Loading discipline metadata…
        </p>
      )}
    </main>
  );
}
