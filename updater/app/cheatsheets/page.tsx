"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CloudUpload,
  Eye,
  EyeOff,
  FileUp,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import api from "@/lib/api";
import type {
  CheatsheetDiscipline,
  CheatsheetDisciplineSummary,
  CheatsheetKind,
  CheatsheetSection,
} from "@/lib/cheatsheets";
import { MarkdownEditor } from "@/components/ui/MarkdownEditor";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/providers/ToastProvider";
import { IconPicker } from "@/components/icons/IconPicker";
import { DisciplineIcon } from "@/components/icons/DisciplineIcon";
import { TechnologyIcon } from "@/components/icons/TechnologyIcon";
import { SearchableMultiSelect } from "@/components/ui/SearchableMultiSelect";
import { TagPicker } from "@/components/ui/TagPicker";
import {
  getDefaultDisciplineIconKey,
  isIconKey,
  resolveDisciplineIconKey,
  searchIconRegistry,
} from "@/components/icons/IconRegistry";

const kinds: { value: CheatsheetKind; label: string }[] = [
  { value: "topic", label: "Topic" },
  { value: "command", label: "Commands" },
  { value: "configuration", label: "Configuration" },
  { value: "procedure", label: "Procedure" },
  { value: "tool", label: "Tool" },
  { value: "tutorial", label: "Tutorial" },
  { value: "learning_path", label: "Learning path" },
];

interface DisciplineDraft {
  slug: string;
  title: string;
  description: string;
  overview: string;
  objectives: string;
  prerequisites: string;
  technologies: string[];
  resources: string;
  tags: string[];
  icon: string;
  published: boolean;
}

interface SectionDraft {
  disciplineId: string;
  slug: string;
  title: string;
  summary: string;
  kind: CheatsheetKind;
  content: string;
  platform: string;
  difficulty: string;
  tags: string[];
  relatedSlugs: string[];
  version: string;
  published: boolean;
}

interface MarkdownSyncResult {
  path: string;
  status: string;
  version?: string;
  error?: string;
}

interface MarkdownSyncReport {
  dryRun: boolean;
  discovered: number;
  unchanged: number;
  wouldCreate: number;
  wouldUpdate: number;
  preservedExisting: number;
  uploaded: number;
  failed: number;
  results: MarkdownSyncResult[];
}

const emptyDiscipline: DisciplineDraft = {
  slug: "",
  title: "",
  description: "",
  overview: "",
  objectives: "",
  prerequisites: "",
  technologies: [],
  resources: "",
  tags: [],
  icon: "",
  published: false,
};

const emptySection: SectionDraft = {
  disciplineId: "",
  slug: "",
  title: "",
  summary: "",
  kind: "topic",
  content: "",
  platform: "Cross-platform",
  difficulty: "Beginner",
  tags: [],
  relatedSlugs: [],
  version: "1.0",
  published: false,
};

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function toDisciplineDraft(discipline: CheatsheetDiscipline): DisciplineDraft {
  return {
    slug: discipline.slug,
    title: discipline.title,
    description: discipline.description,
    overview: discipline.overview,
    objectives: discipline.objectives.join(", "),
    prerequisites: discipline.prerequisites.join(", "),
    technologies: [...discipline.technologies],
    resources: discipline.resources
      .map((resource) => `${resource.title} | ${resource.url}`)
      .join("\n"),
    tags: [...discipline.tags],
    icon: resolveDisciplineIconKey(discipline.icon, discipline.slug),
    published: discipline.published,
  };
}

function toSectionDraft(
  discipline: CheatsheetDiscipline,
  section: CheatsheetSection,
): SectionDraft {
  return {
    disciplineId: discipline.id,
    slug: section.slug,
    title: section.title,
    summary: section.summary,
    kind: section.kind,
    content: section.content,
    platform: section.platform,
    difficulty: section.difficulty,
    tags: [...section.tags],
    relatedSlugs: [...section.relatedSlugs],
    version: section.version,
    published: section.published,
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseResources(value: string) {
  if (!value.trim()) return [];
  return value.split("\n").map((line, index) => {
    const [title, url, ...unexpected] = line.split("|").map((part) => part.trim());
    if (!title || !url || unexpected.length || !url.startsWith("https://")) {
      throw new Error(`Resource line ${index + 1} must be “Title | https://…”`);
    }
    return { title, url };
  });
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

export default function CheatsheetsManagementPage() {
  const [disciplines, setDisciplines] = useState<CheatsheetDiscipline[]>([]);
  const [selected, setSelected] = useState<CheatsheetDiscipline | null>(null);
  const [selectedSection, setSelectedSection] = useState<CheatsheetSection | null>(null);
  const [creatingDiscipline, setCreatingDiscipline] = useState(false);
  const [disciplineDraft, setDisciplineDraft] = useState(emptyDiscipline);
  const [sectionDraft, setSectionDraft] = useState(emptySection);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncConfirmation, setSyncConfirmation] = useState("");
  const [syncReport, setSyncReport] = useState<MarkdownSyncReport | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<"discipline" | "section" | null>(
    null,
  );
  const { toast } = useToast();

  const loadDisciplines = useCallback(async () => {
    const response = await api.get<CheatsheetDisciplineSummary[]>("/cheatsheets/admin");
    const items = response.data.map((item) => ({ ...item, sections: [] }));
    setDisciplines(items);
    setLoadError("");
    return items;
  }, []);

  const loadDiscipline = useCallback(async (slug: string) => {
    const response = await api.get<CheatsheetDiscipline>(
      `/cheatsheets/admin/${encodeURIComponent(slug)}`,
    );
    setSelected(response.data);
    setCreatingDiscipline(false);
    setDisciplines((current) =>
      current.map((item) => (item.id === response.data.id ? response.data : item)),
    );
    setDisciplineDraft(toDisciplineDraft(response.data));
    setSelectedSection(null);
    setSectionDraft({ ...emptySection, disciplineId: response.data.id });
    return response.data;
  }, []);

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      try {
        const response = await api.get<CheatsheetDisciplineSummary[]>(
          "/cheatsheets/admin",
        );
        const items = response.data.map((item) => ({ ...item, sections: [] }));
        if (!active) return;
        setDisciplines(items);
        setLoadError("");
        if (items.length) {
          const detail = await api.get<CheatsheetDiscipline>(
            `/cheatsheets/admin/${encodeURIComponent(items[0].slug)}`,
          );
          if (!active) return;
          setSelected(detail.data);
          setDisciplines((current) =>
            current.map((item) =>
              item.id === detail.data.id ? detail.data : item,
            ),
          );
          setDisciplineDraft(toDisciplineDraft(detail.data));
          setSectionDraft({ ...emptySection, disciplineId: detail.data.id });
        }
      } catch (error) {
        if (active) {
          setLoadError(getErrorMessage(error, "Cheatsheets could not be loaded."));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void initialize();
    return () => {
      active = false;
    };
  }, []);

  const filteredDisciplines = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return disciplines;
    return disciplines
      .map((discipline) => ({
        ...discipline,
        sections: discipline.sections.filter((section) =>
          [section.title, section.summary, section.tags.join(" ")]
            .join(" ")
            .toLowerCase()
            .includes(query),
        ),
      }))
      .filter(
        (discipline) =>
          discipline.title.toLowerCase().includes(query) ||
          discipline.slug.includes(query) ||
          discipline.sections.length > 0,
      );
  }, [disciplines, search]);

  const tagSuggestions = useMemo(
    () =>
      [...new Set(
        disciplines.flatMap((discipline) => [
          ...discipline.tags,
          ...discipline.sections.flatMap((section) => section.tags),
        ]),
      )].sort((left, right) => left.localeCompare(right)),
    [disciplines],
  );
  const technologySuggestions = useMemo(
    () =>
      [...new Set([
        ...disciplines.flatMap((discipline) => discipline.technologies),
        ...searchIconRegistry("").flatMap(({ key, definition }) => [
          key,
          definition.label,
          ...definition.aliases,
        ]),
      ])].sort((left, right) => left.localeCompare(right)),
    [disciplines],
  );
  const platformSuggestions = useMemo(
    () =>
      [...new Set(
        disciplines.flatMap((discipline) =>
          discipline.sections.map((section) => section.platform),
        ),
      )].sort((left, right) => left.localeCompare(right)),
    [disciplines],
  );

  const refreshSelected = async (slug = selected?.slug) => {
    setFormError("");
    const items = await loadDisciplines();
    if (slug) {
      const current = items.find((item) => item.slug === slug);
      if (current) await loadDiscipline(slug);
    }
  };

  const startNewDiscipline = () => {
    setSelected(null);
    setSelectedSection(null);
    setCreatingDiscipline(true);
    setDisciplineDraft(emptyDiscipline);
    setSectionDraft(emptySection);
    setFormError("");
  };

  const startNewSection = () => {
    if (!selected) {
      setFormError("Create or select a discipline before adding subsections.");
      return;
    }
    setSelectedSection(null);
    setSectionDraft({ ...emptySection, disciplineId: selected.id });
    setFormError("");
  };

  const saveDiscipline = async () => {
    if (!disciplineDraft.slug.trim() || !disciplineDraft.title.trim()) {
      setFormError("Discipline slug and title are required.");
      return;
    }
    if (disciplineDraft.icon && !isIconKey(disciplineDraft.icon)) {
      setFormError("Choose an icon from the registered icon library.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const resources = parseResources(disciplineDraft.resources);
      const payload = {
        ...disciplineDraft,
        objectives: splitList(disciplineDraft.objectives),
        prerequisites: splitList(disciplineDraft.prerequisites),
        technologies: disciplineDraft.technologies,
        resources,
        tags: disciplineDraft.tags,
        sortOrder: selected?.sortOrder ?? disciplines.length,
      };
      if (selected) {
        await api.put(`/cheatsheets/admin/disciplines/${selected.id}`, payload);
        toast("Discipline saved");
        await refreshSelected(selected.slug);
      } else {
        const response = await api.post<CheatsheetDiscipline>(
          "/cheatsheets/admin/disciplines",
          payload,
        );
        toast("Discipline created as a draft");
        await refreshSelected(response.data.slug);
      }
    } catch (error) {
      const message = getErrorMessage(error, "Discipline could not be saved.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const saveSection = async () => {
    if (!selected) {
      setFormError("Select a discipline before saving a subsection.");
      return;
    }
    if (!sectionDraft.slug.trim() || !sectionDraft.title.trim()) {
      setFormError("Subsection slug and title are required.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        ...sectionDraft,
        disciplineId: selected.id,
        tags: sectionDraft.tags,
        relatedSlugs: sectionDraft.relatedSlugs,
        sortOrder: selectedSection?.sortOrder ?? selected.sections.length,
      };
      if (selectedSection) {
        await api.put(
          `/cheatsheets/admin/sections/${selectedSection.id}`,
          payload,
        );
        toast("Subsection saved");
      } else {
        await api.post("/cheatsheets/admin/sections", payload);
        toast("Subsection created");
      }
      await refreshSelected(selected.slug);
    } catch (error) {
      const message = getErrorMessage(error, "Subsection could not be saved.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleDisciplinePublication = async () => {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    try {
      const published = !selected.published;
      await api.put(`/cheatsheets/admin/disciplines/${selected.id}`, {
        published,
      });
      toast(published ? "Discipline published" : "Discipline moved to drafts");
      await refreshSelected(selected.slug);
    } catch (error) {
      const message = getErrorMessage(error, "Publication status could not be changed.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleSectionPublication = async () => {
    if (!selectedSection || !selected) return;
    setSaving(true);
    setFormError("");
    try {
      await api.put(`/cheatsheets/admin/sections/${selectedSection.id}`, {
        published: !selectedSection.published,
      });
      toast(selectedSection.published ? "Subsection unpublished" : "Subsection published");
      await refreshSelected(selected.slug);
    } catch (error) {
      const message = getErrorMessage(error, "Publication status could not be changed.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const moveSection = async (section: CheatsheetSection, direction: -1 | 1) => {
    if (!selected) return;
    const currentIndex = selected.sections.findIndex((item) => item.id === section.id);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= selected.sections.length) return;
    const orderedIds = selected.sections.map((item) => item.id);
    [orderedIds[currentIndex], orderedIds[nextIndex]] = [
      orderedIds[nextIndex],
      orderedIds[currentIndex],
    ];
    setSaving(true);
    try {
      await api.put("/cheatsheets/admin/sections/reorder", {
        disciplineId: selected.id,
        orderedIds,
      });
      await refreshSelected(selected.slug);
      toast("Subsection order updated");
    } catch (error) {
      const message = getErrorMessage(error, "Subsections could not be reordered.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteSection = async () => {
    if (!selectedSection || !selected) return;
    setSaving(true);
    try {
      await api.delete(`/cheatsheets/admin/sections/${selectedSection.id}`);
      setConfirmDelete(null);
      toast("Subsection deleted");
      await refreshSelected(selected.slug);
    } catch (error) {
      const message = getErrorMessage(error, "Subsection could not be deleted.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteDiscipline = async () => {
    if (!selected || selected.sections.length) return;
    setSaving(true);
    try {
      await api.delete(`/cheatsheets/admin/disciplines/${selected.id}`);
      setConfirmDelete(null);
      setSelected(null);
      setSelectedSection(null);
      setCreatingDiscipline(false);
      setDisciplineDraft(emptyDiscipline);
      setSectionDraft(emptySection);
      await loadDisciplines();
      toast("Discipline deleted");
    } catch (error) {
      const message = getErrorMessage(error, "Discipline could not be deleted.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const importMarkdown = async (file?: File) => {
    if (!file) return;
    if (file.size > 200_000 || !file.name.toLowerCase().endsWith(".md")) {
      setFormError("Choose a Markdown file no larger than 200 KB.");
      return;
    }
    try {
      const content = await file.text();
      setSectionDraft((current) => ({ ...current, content }));
      setFormError("");
      toast("Markdown imported into the draft editor");
    } catch {
      setFormError("The Markdown file could not be read.");
    }
  };

  const chooseSection = (section: CheatsheetSection) => {
    if (!selected) return;
    setSelectedSection(section);
    setSectionDraft(toSectionDraft(selected, section));
    setFormError("");
  };

  const selectDiscipline = async (slug: string) => {
    try {
      await loadDiscipline(slug);
      setFormError("");
    } catch (error) {
      const message = getErrorMessage(error, "Discipline could not be opened.");
      setFormError(message);
      toast(message, "error");
    }
  };

  const runMarkdownSync = async (dryRun: boolean) => {
    setSyncBusy(true);
    setFormError("");
    try {
      const response = await api.post<MarkdownSyncReport>("/cheatsheets/admin/sync", {
        dryRun,
        ...(dryRun ? {} : { confirmation: "SYNC" }),
      }, { timeout: 140_000 });
      setSyncReport(response.data);
      setSyncConfirmation("");
      toast(
        dryRun
          ? "Markdown preview completed. No files were uploaded."
          : `Markdown sync completed: ${response.data.uploaded} uploaded, ${response.data.preservedExisting} existing entries preserved, ${response.data.failed} failed.`,
        response.data.failed ? "error" : "success",
      );
    } catch (error) {
      const message = getErrorMessage(error, "Markdown synchronization failed.");
      setFormError(message);
      toast(message, "error");
    } finally {
      setSyncBusy(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-400">Loading Cheatsheets workspace…</div>;
  }

  return (
    <div>
      <PageHeader
        title="Cheatsheets"
        description="Manage published cybersecurity references, subsections, tools, procedures, and learning guides."
      />
      <section className="mb-4 rounded-2xl border border-cyan-300/15 bg-[#0b1321]/80 p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <CloudUpload size={16} className="text-cyan-200" />
              Markdown source sync
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Preview local files first. Confirmed uploads are recorded in Turso. Changed
              content that conflicts with an existing section is preserved by default.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/cheatsheets/upload"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.06] px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:border-cyan-200/40 hover:bg-cyan-300/10"
            >
              <FileUp size={14} />
              Upload Markdown file
            </Link>
            <Button
              variant="secondary"
              onClick={() => void runMarkdownSync(true)}
              disabled={syncBusy}
            >
              <RefreshCw size={14} className={syncBusy ? "animate-spin" : ""} />
              Preview files
            </Button>
            <input
              value={syncConfirmation}
              onChange={(event) => setSyncConfirmation(event.target.value)}
              aria-label='Type SYNC to enable Cloudinary upload'
              placeholder="Type SYNC"
              className="h-10 w-28 rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-slate-200 outline-none focus:border-cyan-300/40"
            />
            <Button
              onClick={() => void runMarkdownSync(false)}
              disabled={syncBusy || syncConfirmation !== "SYNC" || !syncReport?.dryRun}
            >
              <CloudUpload size={14} />
              Upload changed files
            </Button>
          </div>
        </div>
        {syncReport && (
          <div className="mt-4 border-t border-white/[0.08] pt-3">
            <p className="text-xs text-slate-300" role="status">
              {syncReport.dryRun ? "Preview" : "Latest upload"}: {syncReport.discovered} discovered,
              {" "}{syncReport.unchanged} unchanged, {syncReport.wouldCreate} new,
              {" "}{syncReport.wouldUpdate} changed, {syncReport.preservedExisting} existing preserved,
              {" "}{syncReport.uploaded} uploaded,
              {" "}{syncReport.failed} failed.
            </p>
            {syncReport.failed > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-rose-200" role="alert">
                {syncReport.results
                  .filter((result) => result.status === "failed")
                  .slice(0, 5)
                  .map((result) => (
                    <li key={`${result.path}-${result.status}`}>
                      {result.path}: {result.error || "Synchronization failed."}
                    </li>
                  ))}
              </ul>
            )}
          </div>
        )}
      </section>
      <div className="-mt-4 mb-4 flex justify-end">
        <Button onClick={startNewDiscipline}>
          <Plus size={14} /> New discipline
        </Button>
      </div>

      {loadError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-3 text-sm text-rose-200">
          Cheatsheet content could not be loaded: {loadError}
        </div>
      )}
      {formError && (
        <div role="alert" className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-4 py-3 text-sm text-amber-100">
          {formError}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-white/[0.08] bg-[#0b1321]/80 p-3">
          <label className="relative block">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search guides…"
              aria-label="Search discipline and subsection titles"
              className="w-full rounded-xl border border-white/[0.08] bg-black/20 py-2 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-cyan-300/30"
            />
          </label>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Disciplines
            </p>
            <button
              type="button"
              id="new-discipline"
              onClick={startNewDiscipline}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-cyan-200 hover:bg-cyan-300/10"
            >
              <Plus size={13} /> New
            </button>
          </div>
          <div className="mt-2 max-h-[60vh] space-y-1 overflow-y-auto">
            {filteredDisciplines.map((discipline) => (
              <div key={discipline.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => void selectDiscipline(discipline.slug)}
                  aria-current={selected?.id === discipline.id ? "page" : undefined}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                    selected?.id === discipline.id
                      ? "bg-cyan-300/10 text-cyan-100"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <DisciplineIcon
                      name={discipline.icon}
                      slug={discipline.slug}
                      size={16}
                    />
                    <span className="truncate">{discipline.title}</span>
                  </span>
                  <span className="ml-2 text-[10px] text-slate-600">
                    {discipline.sectionCount}
                  </span>
                </button>
                {selected?.id === discipline.id && (
                  <div className="ml-5 space-y-0.5 border-l border-white/10 pl-2">
                    {discipline.sections.map((section, index) => (
                      <div key={section.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => chooseSection(section)}
                          className={`min-w-0 flex-1 truncate rounded px-2 py-1.5 text-left text-[11px] ${
                            selectedSection?.id === section.id
                              ? "bg-white/[0.06] text-white"
                              : "text-slate-500 hover:text-slate-200"
                          }`}
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <TechnologyIcon name={section.platform} size={12} />
                            <span className="truncate">{section.title}</span>
                          </span>
                          {!section.published && <span className="ml-1 text-amber-400">Draft</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveSection(section, -1)}
                          disabled={saving || index === 0}
                          aria-label={`Move ${section.title} up`}
                          className="rounded p-1 text-slate-600 hover:text-cyan-200 disabled:opacity-20"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveSection(section, 1)}
                          disabled={saving || index === discipline.sections.length - 1}
                          aria-label={`Move ${section.title} down`}
                          className="rounded p-1 text-slate-600 hover:text-cyan-200 disabled:opacity-20"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={startNewSection}
                      className="mt-1 inline-flex items-center gap-1 px-2 py-1.5 text-[10px] text-cyan-300 hover:text-cyan-100"
                    >
                      <Plus size={12} /> Add subsection
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </aside>

        <section className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#0b1321]/80 p-4 sm:p-5">
          {!selected && !creatingDiscipline ? (
            <EmptyState
              title="Create a discipline"
              description="Create a draft discipline, add subsections, preview them, and publish when the documentation is ready."
            />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                    {selected ? "Discipline metadata" : "New discipline draft"}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <DisciplineIcon
                      name={disciplineDraft.icon}
                      slug={disciplineDraft.slug}
                      size={22}
                    />
                    <h2 className="text-lg font-semibold text-white">
                      {disciplineDraft.title || "Untitled discipline"}
                    </h2>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => void toggleDisciplinePublication()}
                        disabled={
                          saving ||
                          (!selected.published &&
                            !selected.sections.some((section) => section.published))
                        }
                        title={
                          !selected.published &&
                          !selected.sections.some((section) => section.published)
                            ? "Publish at least one subsection first."
                            : undefined
                        }
                      >
                        {selected.published ? <EyeOff size={14} /> : <Eye size={14} />}
                        {selected.published ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => setConfirmDelete("discipline")}
                        disabled={saving || selected.sections.length > 0}
                        title={
                          selected.sections.length
                            ? "Delete all subsections before deleting this discipline."
                            : "Delete discipline"
                        }
                      >
                        <Trash2 size={14} /> Delete
                      </Button>
                    </>
                  )}
                  <Button onClick={() => void saveDiscipline()} disabled={saving}>
                    <Save size={14} /> {saving ? "Saving…" : "Save discipline"}
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <Field
                  label="Title"
                  value={disciplineDraft.title}
                  onChange={(title) =>
                    setDisciplineDraft((current) => ({
                      ...current,
                      title,
                      slug: current.slug || slugify(title),
                    }))
                  }
                />
                <Field
                  label="URL slug"
                  value={disciplineDraft.slug}
                  onChange={(slug) => setDisciplineDraft((current) => ({ ...current, slug }))}
                />
                <div className="md:col-span-2">
                  <IconPicker
                    value={disciplineDraft.icon}
                    defaultKey={getDefaultDisciplineIconKey(disciplineDraft.slug)}
                    title={disciplineDraft.title}
                    description={disciplineDraft.description}
                    onChange={(icon) =>
                      setDisciplineDraft((current) => ({ ...current, icon }))
                    }
                  />
                </div>
                <TagPicker
                  label="Discipline tags"
                  value={disciplineDraft.tags}
                  suggestions={tagSuggestions}
                  onChange={(tags) =>
                    setDisciplineDraft((current) => ({ ...current, tags }))
                  }
                />
                <div className="md:col-span-2">
                  <Field
                    label="Description"
                    value={disciplineDraft.description}
                    onChange={(description) =>
                      setDisciplineDraft((current) => ({ ...current, description }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <TextAreaField
                    label="Learning objectives (comma separated)"
                    value={disciplineDraft.objectives}
                    onChange={(objectives) =>
                      setDisciplineDraft((current) => ({ ...current, objectives }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <TextAreaField
                    label="Prerequisites (comma separated)"
                    value={disciplineDraft.prerequisites}
                    onChange={(prerequisites) =>
                      setDisciplineDraft((current) => ({ ...current, prerequisites }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <TagPicker
                    label="Technologies"
                    value={disciplineDraft.technologies}
                    suggestions={technologySuggestions}
                    placeholder="Search or add a technology"
                    formatNewValue={(value) => value.replace(/\s+/g, " ")}
                    onChange={(technologies) =>
                      setDisciplineDraft((current) => ({
                        ...current,
                        technologies,
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <TextAreaField
                    label="Further learning resources (one Title | https://URL per line)"
                    value={disciplineDraft.resources}
                    onChange={(resources) =>
                      setDisciplineDraft((current) => ({ ...current, resources }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <MarkdownEditor
                    label="Discipline overview"
                    value={disciplineDraft.overview}
                    onChange={(overview) =>
                      setDisciplineDraft((current) => ({ ...current, overview }))
                    }
                  />
                </div>
              </div>
            </>
          )}

          {selected && (
            <div className="mt-8 border-t border-white/[0.08] pt-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                    {selectedSection ? "Subsection editor" : "New subsection draft"}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-white">
                    {sectionDraft.title || "Untitled subsection"}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedSection && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => void toggleSectionPublication()}
                        disabled={saving}
                      >
                        {selectedSection.published ? <EyeOff size={14} /> : <Eye size={14} />}
                        {selectedSection.published ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => setConfirmDelete("section")}
                        disabled={saving}
                      >
                        <Trash2 size={14} /> Delete
                      </Button>
                    </>
                  )}
                  <Button onClick={() => void saveSection()} disabled={saving}>
                    <Save size={14} /> {saving ? "Saving…" : "Save subsection"}
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <Field
                  label="Title"
                  value={sectionDraft.title}
                  onChange={(title) =>
                    setSectionDraft((current) => ({
                      ...current,
                      title,
                      slug: current.slug || slugify(title),
                    }))
                  }
                />
                <Field
                  label="URL slug"
                  value={sectionDraft.slug}
                  onChange={(slug) => setSectionDraft((current) => ({ ...current, slug }))}
                />
                <label className="grid gap-1.5 text-xs text-slate-400">
                  Content type
                  <select
                    value={sectionDraft.kind}
                    onChange={(event) =>
                      setSectionDraft((current) => ({
                        ...current,
                        kind: event.target.value as CheatsheetKind,
                      }))
                    }
                    className={inputClass}
                  >
                    {kinds.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-xs text-slate-400">
                  Platform / product
                  <input
                    list="cheatsheet-platform-options"
                    value={sectionDraft.platform}
                    onChange={(event) =>
                      setSectionDraft((current) => ({
                        ...current,
                        platform: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                  <datalist id="cheatsheet-platform-options">
                    {platformSuggestions.map((platform) => (
                      <option key={platform} value={platform} />
                    ))}
                  </datalist>
                </label>
                <label className="grid gap-1.5 text-xs text-slate-400">
                  Difficulty
                  <select
                    value={sectionDraft.difficulty}
                    onChange={(event) =>
                      setSectionDraft((current) => ({
                        ...current,
                        difficulty: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    {[
                      ...new Set([
                        "Beginner",
                        "Intermediate",
                        "Advanced",
                        sectionDraft.difficulty,
                      ]),
                    ]
                      .filter(Boolean)
                      .map((difficulty) => (
                        <option key={difficulty} value={difficulty}>
                          {difficulty}
                        </option>
                      ))}
                  </select>
                </label>
                <Field
                  label="Version"
                  value={sectionDraft.version}
                  onChange={(version) =>
                    setSectionDraft((current) => ({ ...current, version }))
                  }
                />
                <div className="md:col-span-2">
                  <Field
                    label="Short description"
                    value={sectionDraft.summary}
                    onChange={(summary) =>
                      setSectionDraft((current) => ({ ...current, summary }))
                    }
                  />
                </div>
                <TagPicker
                  label="Subsection tags"
                  value={sectionDraft.tags}
                  suggestions={tagSuggestions}
                  onChange={(tags) =>
                    setSectionDraft((current) => ({ ...current, tags }))
                  }
                />
                <div className="md:col-span-2">
                  <SearchableMultiSelect
                    label="Related subsections"
                    value={sectionDraft.relatedSlugs}
                    options={
                      selected?.sections
                        .filter(
                          (section) => section.id !== selectedSection?.id,
                        )
                        .map((section) => ({
                          value: section.slug,
                          label: section.title,
                          description: `${section.slug} · ${section.kind}`,
                        })) ?? []
                    }
                    onChange={(relatedSlugs) =>
                      setSectionDraft((current) => ({
                        ...current,
                        relatedSlugs,
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-200">Documentation Markdown</p>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-cyan-300/30">
                      <FileUp size={13} /> Import .md
                      <input
                        type="file"
                        accept=".md,text/markdown"
                        className="sr-only"
                        onChange={(event) => {
                          void importMarkdown(event.target.files?.[0]);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <MarkdownEditor
                    label="Subsection content"
                    value={sectionDraft.content}
                    onChange={(content) =>
                      setSectionDraft((current) => ({ ...current, content }))
                    }
                  />
                  <p className="mt-2 text-[11px] text-slate-500">
                    Publishing requires a short summary and at least 80 characters of documentation. Verify code and links before publishing.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {selected && selected.sections.length === 0 && (
        <p className="mt-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-3 text-xs text-amber-100">
          This discipline has no subsections yet. Add at least one guide before publishing the discipline.
        </p>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={confirmDelete === "discipline" ? "Delete discipline?" : "Delete subsection?"}
        description={
          confirmDelete === "discipline"
            ? `“${selected?.title || "This discipline"}” will be permanently removed. Disciplines with subsections cannot be deleted.`
            : `“${selectedSection?.title || "This subsection"}” will be permanently removed. Published content disappears from the public reference immediately.`
        }
        onConfirm={() =>
          void (confirmDelete === "discipline" ? deleteDiscipline() : deleteSection())
        }
        onCancel={() => setConfirmDelete(null)}
        loading={saving}
      />
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-white/[0.08] bg-black/20 px-3 py-2.5 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/30";

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1.5 text-xs text-slate-400">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1.5 text-xs text-slate-400">
      {label}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        className={`${inputClass} resize-y`}
      />
    </label>
  );
}
