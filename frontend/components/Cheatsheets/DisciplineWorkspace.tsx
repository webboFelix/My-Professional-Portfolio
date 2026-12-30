"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type TouchEvent,
  type WheelEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Expand,
  FileCode2,
  Info,
  ListFilter,
  LockKeyhole,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Share2,
  Shield,
  Star,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { MarkdownRenderer } from "@/components/UI/MarkdownRenderer";
import {
  getCheatsheetDiscipline,
  listCheatsheetEntries,
  type CheatsheetDiscipline,
  type CheatsheetListEntry,
  type CheatsheetSection,
} from "@/lib/cheatsheets";
import { DisciplineIcon } from "@/components/icons/DisciplineIcon";
import { TechnologyIcon } from "@/components/icons/TechnologyIcon";
import {
  adjacentItem,
  boundaryDirection,
  type BoundaryDirection,
} from "@/lib/cheatsheetSearch.mjs";
import {
  knowledgeCommandItem,
  knowledgeSectionItem,
  useKnowledgePreferences,
} from "./useKnowledgePreferences";

function technologyLabel(value: string) {
  const name = value.toLowerCase();
  if (/aws|amazon/.test(name)) return "AWS";
  if (/azure|entra/.test(name)) return "Azure";
  if (/google cloud|\bgcp\b|gcloud/.test(name)) return "GCP";
  if (/kubernetes|\bk8s\b/.test(name)) return "Kubernetes";
  if (/^tools?$/.test(name)) return "Tools";
  if (/^labs?$|tutorial/.test(name)) return "Labs";
  return value;
}

function matchesTechnology(section: CheatsheetSection, technology: string) {
  const name = technology.toLowerCase();
  const text = [
    section.title,
    section.summary,
    section.platform,
    section.content,
    ...section.tags,
  ].join(" ").toLowerCase();
  if (name === "aws") return /aws|amazon/.test(text);
  if (name === "azure") return /azure|entra/.test(text);
  if (name === "gcp") return /google cloud|\bgcp\b|gcloud/.test(text);
  if (name === "security") return /security|iam|firewall|encryption|audit/.test(text);
  if (name === "kubernetes") return /kubernetes|\bk8s\b/.test(text);
  if (name === "tools") return section.kind === "tool";
  if (name === "labs") return section.kind === "tutorial";
  return text.includes(name);
}

export function DisciplineWorkspace({
  slug,
  initialSectionId,
  initialTechnology,
}: {
  slug: string;
  initialSectionId: string;
  initialTechnology: string;
}) {
  const router = useRouter();
  const [discipline, setDiscipline] = useState<CheatsheetDiscipline | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadedSlug, setLoadedSlug] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [selectedTechnology, setSelectedTechnology] = useState(initialTechnology);
  const [copied, setCopied] = useState("");
  const [workspaceFullscreen, setWorkspaceFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const {
    preferences,
    toggleFavorite,
    toggleBookmark,
    isFavorite,
    isBookmarked,
    recordRecentlyViewed,
    recordRecentlyCopied,
    recordReadingProgress,
  } = useKnowledgePreferences();

  useEffect(() => {
    let active = true;
    void getCheatsheetDiscipline(slug)
      .then((result) => {
        if (!active) return;
        setDiscipline(result);
        setLoadError("");
        setLoadedSlug(slug);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof Error ? error.message : "The discipline could not be loaded.",
        );
        setDiscipline(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!discipline) return;
    const requestedSection = initialSectionId
      ? discipline.sections.find((section) => section.id === initialSectionId)
      : undefined;
    const defaultSection =
      discipline.slug === "cloud-computing" ? discipline.sections[0] : undefined;
    setSelectedId(requestedSection?.id || defaultSection?.id || "");
  }, [discipline, initialSectionId]);

  useEffect(() => {
    setSelectedTechnology(initialTechnology);
  }, [initialTechnology]);

  const selectedSection = useMemo(
    () => discipline?.sections.find((section) => section.id === selectedId) ?? null,
    [discipline, selectedId],
  );
  const lastRecorded = useRef("");

  useEffect(() => {
    if (!discipline || !selectedSection || lastRecorded.current === selectedSection.id) {
      return;
    }
    lastRecorded.current = selectedSection.id;
    recordRecentlyViewed(knowledgeSectionItem(discipline, selectedSection));
  }, [discipline, recordRecentlyViewed, selectedSection]);

  const selectSection = useCallback(
    (id: string) => {
      if (!discipline) return;
      setSelectedId(id);
      const target = id
        ? `/cheatsheets/${encodeURIComponent(discipline.slug)}?section=${encodeURIComponent(id)}`
        : `/cheatsheets/${encodeURIComponent(discipline.slug)}`;
      router.replace(target, { scroll: false });
    },
    [discipline, router],
  );

  const copyText = useCallback(
    async (value: string, label: string, onSuccess?: () => void) => {
    try {
      await navigator.clipboard.writeText(value);
      onSuccess?.();
      setCopied(label);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setCopied(`failed:${label}`);
      window.setTimeout(() => setCopied(""), 2200);
    }
    },
    [],
  );

  useEffect(() => {
    const updateFullscreenState = () => {
      setWorkspaceFullscreen(document.fullscreenElement === workspaceRef.current);
    };
    document.addEventListener("fullscreenchange", updateFullscreenState);
    return () => document.removeEventListener("fullscreenchange", updateFullscreenState);
  }, []);

  const shareGuide = () => {
    if (!discipline) return;
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      void navigator
        .share({ title: discipline.title, text: discipline.description, url })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          void copyText(url, "share");
        });
      return;
    }
    void copyText(url, "share");
  };

  const toggleWorkspaceFullscreen = async () => {
    const element = workspaceRef.current;
    if (!element) return;
    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }
    } catch {
      setCopied("failed:fullscreen");
      window.setTimeout(() => setCopied(""), 2200);
    }
  };

  if (loading || loadedSlug !== slug) {
    return (
      <div className="knowledge-loading-page" role="status">
        <div className="knowledge-spinner" />
        Loading discipline reference…
      </div>
    );
  }
  if (!discipline || loadError) {
    return (
      <div className="knowledge-empty-state knowledge-not-found">
        <Shield size={25} />
        <h1>Discipline unavailable</h1>
        <p>{loadError || "This discipline is not published or does not exist."}</p>
        <Link href="/cheatsheets" className="knowledge-primary-button">
          <ArrowLeft size={15} /> Return to all disciplines
        </Link>
      </div>
    );
  }

  const selectedItem = selectedSection
    ? knowledgeSectionItem(discipline, selectedSection)
    : null;
  const visibleSections = selectedTechnology
    ? discipline.sections.filter((section) =>
        matchesTechnology(section, selectedTechnology),
      )
    : discipline.sections;
  const technologyTabNames = new Set(
    discipline.technologies.map(technologyLabel),
  );
  if (discipline.sections.some((section) => matchesTechnology(section, "Security"))) {
    technologyTabNames.add("Security");
  }
  if (discipline.sections.some((section) => matchesTechnology(section, "Kubernetes"))) {
    technologyTabNames.add("Kubernetes");
  }
  if (discipline.sections.some((section) => section.kind === "tool")) {
    technologyTabNames.add("Tools");
  }
  if (discipline.sections.some((section) => section.kind === "tutorial")) {
    technologyTabNames.add("Labs");
  }
  const technologyTabs = Array.from(technologyTabNames).filter((technology) =>
    discipline.sections.some((section) => matchesTechnology(section, technology)),
  );
  const commandReferenceCount = discipline.commandSectionCount;
  const heroDescription =
    discipline.slug === "cloud-computing"
      ? "Master cloud platforms and secure them effectively"
      : discipline.description;
  const disciplineItem = {
    key: `discipline:${discipline.id}`,
    id: discipline.id,
    title: discipline.title,
    description: discipline.description,
    kind: "discipline",
    disciplineSlug: discipline.slug,
    disciplineTitle: discipline.title,
    sectionSlug: "",
    href: `/cheatsheets/${encodeURIComponent(discipline.slug)}`,
  };

  return (
    <div className="knowledge-discipline-page" ref={workspaceRef}>
      <div className="knowledge-breadcrumb">
        <Link href="/cheatsheets">Knowledge base</Link>
        <span>/</span>
        <span>Disciplines</span>
        <span>/</span>
        <strong>{discipline.title}</strong>
        <div className="knowledge-guide-actions">
          <button
            type="button"
            className="knowledge-guide-copy"
            onClick={() => toggleFavorite(disciplineItem)}
            aria-pressed={isFavorite(disciplineItem.key)}
            title={isFavorite(disciplineItem.key) ? "Remove from favorites" : "Add to favorites"}
          >
            <Star size={13} fill={isFavorite(disciplineItem.key) ? "currentColor" : "none"} />
            <span>{isFavorite(disciplineItem.key) ? "Favorited" : "Add to favorites"}</span>
          </button>
          <button
            type="button"
            className="knowledge-guide-copy"
            onClick={() => toggleBookmark(disciplineItem)}
            aria-pressed={isBookmarked(disciplineItem.key)}
            title={isBookmarked(disciplineItem.key) ? "Remove bookmark" : "Bookmark discipline"}
          >
            <Bookmark size={13} fill={isBookmarked(disciplineItem.key) ? "currentColor" : "none"} />
            <span>{isBookmarked(disciplineItem.key) ? "Bookmarked" : "Bookmark"}</span>
          </button>
          <button
            type="button"
            className="knowledge-guide-copy"
            onClick={shareGuide}
            aria-label={
              copied === "failed:share"
                ? "Could not copy the discipline link"
                : copied === "share"
                  ? "Discipline link copied"
                  : "Share discipline"
            }
          >
            {copied === "share" ? <Check size={13} /> : <Share2 size={13} />}
            <span>
              {copied === "failed:share"
                ? "Copy failed"
                : copied === "share"
                  ? "Copied"
                  : "Share"}
            </span>
          </button>
          <button
            type="button"
            className="knowledge-guide-copy knowledge-guide-fullscreen"
            onClick={() => void toggleWorkspaceFullscreen()}
            aria-label={workspaceFullscreen ? "Exit fullscreen" : "Open fullscreen"}
            title={workspaceFullscreen ? "Exit fullscreen" : "Open fullscreen"}
          >
            {workspaceFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
        {copied === "failed:fullscreen" && (
          <span className="knowledge-guide-feedback" role="alert">
            Fullscreen is unavailable in this browser.
          </span>
        )}
      </div>

      <div className="knowledge-document-grid">
        <div className="knowledge-reading-column">
          <section className="knowledge-discipline-hero">
            <div className="knowledge-discipline-hero-icon">
              <DisciplineIcon
                name={discipline.icon}
                slug={discipline.slug}
                size={42}
              />
              {discipline.slug === "cloud-computing" && (
                <LockKeyhole className="knowledge-cloud-lock" size={17} aria-hidden="true" />
              )}
            </div>
            <div className="knowledge-discipline-hero-copy">
              <span className="knowledge-eyebrow">
                <span className="knowledge-live-dot" />
                DISCIPLINE REFERENCE
              </span>
              <h1>{discipline.title}</h1>
              <p>{heroDescription}</p>
              <div className="knowledge-hero-tags">
                <span>{discipline.sectionCount} subsections</span>
                <span>{commandReferenceCount} command references</span>
                <span>Updated {new Date(discipline.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="knowledge-discipline-hero-mark" aria-hidden="true">
              <button
                type="button"
                className="knowledge-command-count"
                aria-label={`${commandReferenceCount} published command references`}
                onClick={() =>
                  document.getElementById("subsections")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  })
                }
              >
                <span>{commandReferenceCount} References</span>
                <ChevronDown size={13} aria-hidden="true" />
              </button>
            </div>
          </section>

          <div className="knowledge-discipline-tabs" aria-label="Discipline sections">
            <a href="#overview" className={selectedTechnology ? "" : "is-active"}><Info size={13} /> Overview</a>
            {technologyTabs.slice(0, 7).map((technology) => {
              return (
                <button
                  type="button"
                  key={technology}
                  className={selectedTechnology === technology ? "is-active" : ""}
                  aria-pressed={selectedTechnology === technology}
                  onClick={() => {
                    const target = `/cheatsheets/${encodeURIComponent(discipline.slug)}?technology=${encodeURIComponent(technology)}`;
                    setSelectedTechnology(technology);
                    router.replace(target, { scroll: false });
                  }}
                >
                  <TechnologyIcon name={technology} size={13} />
                  {technology}
                </button>
              );
            })}
          </div>

          <section id="subsections" className="knowledge-subsections">
            <div className="knowledge-subsection-list">
              {visibleSections.map((section) => {
                const active = selectedId === section.id;
                return (
                  <div className="knowledge-guide-entry" key={section.id}>
                    <SubsectionButton
                      section={section}
                      index={discipline.sections.findIndex((item) => item.id === section.id)}
                      active={active}
                      onClick={() => selectSection(active ? "" : section.id)}
                    />
                    {active && (
                      <DocumentationPanel
                        discipline={discipline}
                        selected={selectedSection}
                        selectedItem={selectedItem}
                        onSelect={selectSection}
                        copyText={copyText}
                        copied={copied}
                      />
                    )}
                  </div>
                );
              })}
              {visibleSections.length === 0 && (
                <div className="knowledge-empty-state">
                  {selectedTechnology
                    ? `No published guides match ${selectedTechnology} yet.`
                    : "No published subsections are available yet."}
                </div>
              )}
            </div>
          </section>

          <section id="overview" className="knowledge-overview-card">
            <div className="knowledge-card-heading">
              <span><Info size={15} /> Overview</span>
              <span className="knowledge-readonly-label">REFERENCE</span>
            </div>
            <MarkdownRenderer content={discipline.overview} accent="cyan" />
          </section>

          <div className="knowledge-objective-grid">
            <ListCard title="Learning objectives" items={discipline.objectives} />
            <ListCard title="Prerequisites" items={discipline.prerequisites} />
          </div>

          <section className="knowledge-technology-card">
            <div className="knowledge-card-heading">
              <span><ListFilter size={15} /> Technology index</span>
              <span>{discipline.technologies.length}</span>
            </div>
            <div className="knowledge-chip-list">
              {discipline.technologies.map((technology) => (
                <span key={technology}>
                  <TechnologyIcon name={technology} size={12} />
                  {technology}
                </span>
              ))}
            </div>
          </section>

          <section id="resources" className="knowledge-resources-card">
            <div className="knowledge-card-heading">
              <span><FileCode2 size={15} /> Further learning</span>
            </div>
            <div className="knowledge-resource-list">
              {discipline.resources.map((resource) => (
                <a
                  href={resource.url}
                  key={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{resource.title}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>

          <p className="knowledge-safety-note">
            <Shield size={14} />
            Use commands only on systems you own or are explicitly authorized to administer or assess.
            Documentation is not executed by this site.
          </p>
        </div>

        <aside className="knowledge-reference-rail" aria-label="Reference tools">
          <LiveTerminal selected={selectedSection} copyText={copyText} copied={copied} />
          <QuickTools />
        </aside>
      </div>
    </div>
  );
}

function commandFromSection(section: CheatsheetSection | null) {
  if (!section) return "";
  const blocks = section.content.matchAll(
    /(?:```|~~~)[^\n]*\n([\s\S]*?)(?:```|~~~)/g,
  );
  const commands = Array.from(blocks)
    .flatMap((block) => block[1].split("\n"))
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("$"));
  return (
    commands.find((line) => /\baws sts get-caller-identity\b/.test(line)) ||
    commands[0] ||
    ""
  );
}

function LiveTerminal({
  selected,
  copyText,
  copied,
}: {
  selected: CheatsheetSection | null;
  copyText: (value: string, label: string) => Promise<void>;
  copied: string;
}) {
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [cleared, setCleared] = useState(false);
  const command = useMemo(() => commandFromSection(selected), [selected]);

  useEffect(() => setCleared(false), [selected?.id]);

  const output =
    selected?.slug === "aws-cli-identity"
      ? JSON.stringify(
          {
            UserId: "EXAMPLE-USER-ID",
            Account: "<account-id>",
            Arn: "arn:aws:iam::<account-id>:role/audit-readonly",
          },
          null,
          2,
        )
      : "Output is illustrative only; this page does not execute commands.";

  return (
    <section
      className={`knowledge-live-terminal ${maximized ? "is-maximized" : ""} ${
        minimized ? "is-minimized" : ""
      }`}
      aria-label="Simulated command reference terminal"
    >
      <div className="knowledge-live-terminal-toolbar">
        <div className="knowledge-live-terminal-title">
          <span className="knowledge-live-dot" />
          <Terminal size={14} aria-hidden="true" />
          <strong>Live Terminal</strong>
          <span className="knowledge-terminal-simulation">SIMULATED</span>
        </div>
        <div className="knowledge-live-terminal-actions">
          <button type="button" onClick={() => setCleared(true)} title="Clear terminal">
            <X size={13} /> Clear
          </button>
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            aria-label={maximized ? "Restore terminal size" : "Maximize terminal"}
            title={maximized ? "Restore terminal size" : "Maximize terminal"}
          >
            {maximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
          <button
            type="button"
            onClick={() => setMinimized((value) => !value)}
            aria-label={minimized ? "Restore terminal" : "Minimize terminal"}
            title={minimized ? "Restore terminal" : "Minimize terminal"}
          >
            {minimized ? <PanelRightOpen size={13} /> : <PanelRightClose size={13} />}
          </button>
        </div>
      </div>
      {!minimized && (
        <>
          <div className="knowledge-live-terminal-output">
            {cleared ? (
              <p className="knowledge-terminal-cleared">Terminal display cleared.</p>
            ) : command ? (
              <>
                <p className="knowledge-terminal-prompt">
                  <strong>webbo@cybersec:~$</strong> <code>{command}</code>
                  <button
                    type="button"
                    onClick={() => void copyText(command, "terminal")}
                    aria-label={copied === "terminal" ? "Command copied" : "Copy command"}
                  >
                    {copied === "terminal" ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </p>
                <pre>{output}</pre>
                <p className="knowledge-terminal-example">
                  ✓ Example output only. No command was executed.
                </p>
              </>
            ) : (
              <div className="knowledge-terminal-placeholder">
                <p>
                  <strong>reference@cybersecurityhub</strong>:~${" "}
                  <span>Select a documented command</span>
                </p>
                <pre>Examples and output are shown for reference only.</pre>
              </div>
            )}
          </div>
          <div className="knowledge-live-terminal-status">
            <span>REFERENCE MODE</span>
            <span>Command execution disabled</span>
          </div>
        </>
      )}
    </section>
  );
}

function QuickTools() {
  const [tools, setTools] = useState<CheatsheetListEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void listCheatsheetEntries("tool", 1, controller.signal)
      .then((result) => {
        if (active) setTools(result.items);
      })
      .catch((cause: unknown) => {
        if (active && !controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Published tool references are unavailable.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <section className="knowledge-quick-tools">
      <div className="knowledge-card-heading">
        <span><Wrench size={15} aria-hidden="true" /> Quick tools</span>
        <Link href="/cheatsheets?view=tools">VIEW ALL <ArrowRight size={12} /></Link>
      </div>
      <div className="knowledge-quick-tools-grid">
        {tools.slice(0, 10).map((tool) => {
          return (
            <Link
              key={tool.id}
              href={`/cheatsheets/${encodeURIComponent(tool.disciplineSlug)}?section=${encodeURIComponent(tool.id)}`}
              className="knowledge-quick-tool"
              title={tool.summary}
              aria-label={`Open ${tool.title} reference`}
            >
              <span className="knowledge-quick-tool-icon">
                <TechnologyIcon name={`${tool.title} ${tool.platform}`} size={17} />
              </span>
              <span>{tool.title}</span>
              <ArrowRight size={12} aria-hidden="true" />
            </Link>
          );
        })}
        {!loading && !error && tools.length === 0 && (
          <p className="knowledge-quick-tools-message">
            No published tool references yet.
          </p>
        )}
        {loading && (
          <p className="knowledge-quick-tools-message" role="status">
            Loading published tools…
          </p>
        )}
        {error && (
          <p className="knowledge-quick-tools-message" role="alert">
            Tool references unavailable: {error}
          </p>
        )}
      </div>
    </section>
  );
}

function ListCard({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="knowledge-list-card">
      <div className="knowledge-card-heading"><span>{title}</span></div>
      {items.length ? (
        <ul>
          {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      ) : (
        <p className="knowledge-muted">No items listed.</p>
      )}
    </section>
  );
}

function SubsectionButton({
  section,
  index,
  active,
  onClick,
}: {
  section: CheatsheetSection;
  index: number;
  active: boolean;
  onClick: () => void;
}) {
  const kindLabel = section.kind.replace("_", " ");
  const sectionTitle =
    section.slug === "aws-cli-identity" ? "AWS CLI" : section.title;
  const sectionSummary =
    section.slug === "aws-cli-identity"
      ? "Manage AWS services from the command line."
      : section.summary;
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.18) }}
      onClick={onClick}
      aria-expanded={active}
      className={`knowledge-subsection-button ${active ? "is-active" : ""}`}
    >
      <span className="knowledge-subsection-number knowledge-subsection-brand-icon">
        <TechnologyIcon name={section.platform} size={17} />
      </span>
      <span className="knowledge-subsection-copy">
        <span className="knowledge-subsection-title">{sectionTitle}</span>
        <span className="knowledge-subsection-summary">{sectionSummary}</span>
        <span className="knowledge-subsection-tags">
          <span>{kindLabel}</span>
          <span>{section.platform}</span>
          {section.commandCount > 0 && <span>{section.commandCount} code blocks</span>}
        </span>
      </span>
      {section.commandCount > 0 && (
        <span className="knowledge-subsection-command-count">
          {section.commandCount} code blocks
        </span>
      )}
      {active ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
    </motion.button>
  );
}

function DocumentationPanel({
  discipline,
  selected,
  selectedItem,
  onSelect,
  copyText,
  copied,
}: {
  discipline: CheatsheetDiscipline;
  selected: CheatsheetSection | null;
  selectedItem: ReturnType<typeof knowledgeSectionItem> | null;
  onSelect: (id: string) => void;
  copyText: (value: string, label: string, onSuccess?: () => void) => Promise<void>;
  copied: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const moveLocked = useRef(false);
  const touchStart = useRef<{ y: number; top: number; height: number; view: number } | null>(null);
  const savedPositions = useRef(new Map<string, number>());
  const [maximized, setMaximized] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const transitioning = useRef(false);
  const {
    preferences,
    toggleFavorite,
    toggleBookmark,
    isFavorite,
    isBookmarked,
    recordRecentlyCopied,
    recordReadingProgress,
    setAutoAdvance,
  } = useKnowledgePreferences();

  const orderedSections = discipline.sections;
  const guideHeadings = selected
    ? Array.from(selected.content.matchAll(/^#{2,3}\s+(.+)$/gm), (heading) =>
        heading[1].trim(),
      )
    : [];

  useEffect(() => {
    if (!selected) return;
    transitioning.current = true;
    const frame = window.requestAnimationFrame(() => {
      const panel = scrollRef.current;
      if (panel) {
        const restored = savedPositions.current.get(selected.id) ?? 0;
        panel.scrollTop = restored;
      }
      window.requestAnimationFrame(() => {
        transitioning.current = false;
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selected?.id]);

  useEffect(() => {
    if (!maximized) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setMaximized(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized]);

  const navigate = useCallback(
    (direction: BoundaryDirection, manual = false) => {
      if (!selected) return;
      if (!manual && (!preferences.autoAdvance || moveLocked.current)) return;
      const next = adjacentItem(orderedSections, selected.id, direction);
      if (!next) return;
      moveLocked.current = true;
      window.setTimeout(() => {
        moveLocked.current = false;
      }, 420);
      onSelect(next.id);
    },
    [onSelect, orderedSections, preferences.autoAdvance, selected],
  );

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!selected || !preferences.autoAdvance || transitioning.current) return;
    const panel = event.currentTarget;
    const direction = boundaryDirection({
      scrollTop: panel.scrollTop,
      clientHeight: panel.clientHeight,
      scrollHeight: panel.scrollHeight,
      deltaY: event.deltaY,
    });
    if (direction) {
      event.preventDefault();
      navigate(direction);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (!selected || !preferences.autoAdvance || event.touches.length !== 1) return;
    const panel = event.currentTarget;
    const maxTop = panel.scrollHeight - panel.clientHeight;
    touchStart.current = {
      y: event.touches[0].clientY,
      top: panel.scrollTop,
      height: panel.scrollHeight,
      view: panel.clientHeight,
    };
    if (maxTop < 0) touchStart.current = null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || !preferences.autoAdvance || !selected) return;
    const panel = event.currentTarget;
    const touch = event.changedTouches[0];
    if (!touch || start.height <= start.view + 8) return;
    const delta = start.y - touch.clientY;
    const atBottom = start.height - start.view - start.top <= 8;
    const atTop = start.top <= 8;
    if (delta > 35 && atBottom) navigate("next");
    if (delta < -35 && atTop) navigate("previous");
  };

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!selected || !preferences.autoAdvance || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.target !== event.currentTarget) return;
    const panel = event.currentTarget;
    const direction = event.key === "ArrowDown" ? "next" : event.key === "ArrowUp" ? "previous" : null;
    if (!direction) return;
    const isScrollable = panel.scrollHeight > panel.clientHeight + 8;
    const atBottom =
      panel.scrollHeight - panel.clientHeight - panel.scrollTop <= 8;
    const atTop = panel.scrollTop <= 8;
    if (isScrollable && ((direction === "next" && atBottom) || (direction === "previous" && atTop))) {
      event.preventDefault();
      navigate(direction);
    }
  };

  const handlePanelScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (!selected) return;
    const panel = event.currentTarget;
    savedPositions.current.set(selected.id, panel.scrollTop);
    const maxScroll = panel.scrollHeight - panel.clientHeight;
    const progress = maxScroll > 0 ? panel.scrollTop / maxScroll : 0;
    recordReadingProgress(selected.id, progress);
  };

  const copySelected = () => {
    if (!selected) return;
    void copyText(selected.content, `section:${selected.id}`, () => {
      if (selectedItem) recordRecentlyCopied(selectedItem);
    });
  };

  const scrollToGuideHeading = (index: number) => {
    const heading = scrollRef.current?.querySelectorAll("h1, h2, h3")[index];
    heading?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const favoriteSelected = () => {
    if (selectedItem) toggleFavorite(selectedItem);
  };
  const bookmarkSelected = () => {
    if (selectedItem) toggleBookmark(selectedItem);
  };

  const baseItem = selectedItem;
  const progress = selected
    ? preferences.readingProgress[selected.id] ?? 0
    : 0;
  const currentIndex = selected
    ? orderedSections.findIndex((section) => section.id === selected.id)
    : -1;
  const previous = currentIndex > 0 ? orderedSections[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < orderedSections.length - 1
      ? orderedSections[currentIndex + 1]
      : null;

  return (
    <>
      {maximized && (
        <button
          type="button"
          className="knowledge-doc-maximize-backdrop"
          aria-label="Exit maximized documentation panel"
          onClick={() => setMaximized(false)}
        />
      )}
      <section
        className={`knowledge-doc-panel is-inline-guide ${maximized ? "is-maximized" : ""} ${
          minimized ? "is-minimized" : ""
        }`}
        aria-label="Selected documentation"
      >
      <div className="knowledge-doc-toolbar">
        <div className="knowledge-doc-terminal-label">
          <span className="knowledge-live-dot" />
          <FileCode2 size={14} aria-hidden="true" />
          <span>REFERENCE GUIDE</span>
        </div>
        <div className="knowledge-doc-toolbar-actions">
          {selected && (
            <button type="button" onClick={() => onSelect("")} aria-label="Clear selected documentation" title="Clear panel">
              <X size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((value) => !value)}
            aria-label={minimized ? "Restore documentation panel" : "Minimize documentation panel"}
            title={minimized ? "Restore" : "Minimize"}
          >
            {minimized ? <PanelRightOpen size={14} /> : <PanelRightClose size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            aria-label={maximized ? "Exit maximized documentation panel" : "Maximize documentation panel"}
            title={maximized ? "Restore panel size" : "Maximize panel"}
          >
            {maximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {minimized ? (
        <button
          type="button"
          className="knowledge-doc-minimized"
          onClick={() => setMinimized(false)}
        >
          <PanelRightOpen size={15} />
          {selected?.title || "Choose a subsection to open its documentation"}
          <Expand size={14} />
        </button>
      ) : (
        <>
          {selected ? (
            <>
              <div className="knowledge-doc-heading">
                <div>
                  <span className="knowledge-doc-kicker">
                    {selected.kind.replace("_", " ").toUpperCase()} · {selected.platform}
                  </span>
                  <h2>{selected.title}</h2>
                  <p>{selected.summary}</p>
                </div>
                <div className="knowledge-doc-item-actions">
                  <button
                    type="button"
                    onClick={favoriteSelected}
                    aria-label={isFavorite(baseItem?.key || "") ? "Remove from favorites" : "Add to favorites"}
                    aria-pressed={isFavorite(baseItem?.key || "")}
                    title="Favorite subsection"
                  >
                    <Star
                      size={15}
                      fill={isFavorite(baseItem?.key || "") ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={bookmarkSelected}
                    aria-label={isBookmarked(baseItem?.key || "") ? "Remove bookmark" : "Bookmark subsection"}
                    aria-pressed={isBookmarked(baseItem?.key || "")}
                    title="Bookmark subsection"
                  >
                    <Bookmark
                      size={15}
                      fill={isBookmarked(baseItem?.key || "") ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              </div>

              <div className="knowledge-doc-actions">
                <button type="button" onClick={copySelected}>
                  {copied === `section:${selected.id}` ? <Check size={13} /> : <Copy size={13} />}
                  {copied === `failed:section:${selected.id}` ? "Copy failed" : copied === `section:${selected.id}` ? "Copied" : "Copy subsection"}
                </button>
                <label className="knowledge-auto-toggle">
                  <input
                    type="checkbox"
                    checked={preferences.autoAdvance}
                    onChange={(event) => setAutoAdvance(event.target.checked)}
                    aria-label="Enable automatic subsection progression"
                  />
                  Auto next
                </label>
                <div className="knowledge-doc-position">
                  <span>{currentIndex + 1} / {orderedSections.length}</span>
                </div>
              </div>

              <div className="knowledge-reading-progress" aria-label={`Reading progress ${Math.round(progress * 100)} percent`}>
                <span style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>

              <div className="knowledge-guide-readarea">
                {guideHeadings.length > 0 && (
                  <nav className="knowledge-guide-outline" aria-label="Guide sections">
                    {guideHeadings.map((heading, index) => (
                      <button
                        type="button"
                        key={`${heading}-${index}`}
                        onClick={() => scrollToGuideHeading(index)}
                      >
                        {heading}
                      </button>
                    ))}
                  </nav>
                )}
                <div
                  ref={scrollRef}
                  className="knowledge-doc-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label={`${selected.title} documentation. Scroll here to read.`}
                  onScroll={handlePanelScroll}
                  onWheel={handleWheel}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  onKeyDown={handlePanelKeyDown}
                >
                  <div className="knowledge-doc-content">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={selected.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        transition={{ duration: 0.18 }}
                      >
                        <MarkdownRenderer
                          content={selected.content}
                          accent="green"
                          onCopied={(code) => {
                            if (baseItem) {
                              recordRecentlyCopied(
                                knowledgeCommandItem(baseItem, code),
                              );
                            }
                          }}
                          isCodeFavorite={(code) =>
                            baseItem
                              ? isFavorite(
                                  knowledgeCommandItem(baseItem, code).key,
                                )
                              : false
                          }
                          onToggleCodeFavorite={(code) => {
                            if (baseItem) {
                              toggleFavorite(
                                knowledgeCommandItem(baseItem, code),
                              );
                            }
                          }}
                        />
                      </motion.div>
                    </AnimatePresence>

                    {selected.relatedSlugs.length > 0 && (
                      <div className="knowledge-related-section">
                        <p>Related subsections</p>
                        {selected.relatedSlugs.map((relatedSlug) => {
                          const related = orderedSections.find(
                            (section) => section.slug === relatedSlug,
                          );
                          if (!related) return null;
                          return (
                            <button
                              type="button"
                              key={related.id}
                              onClick={() => onSelect(related.id)}
                            >
                              {related.title} <ArrowRight size={13} />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <p className="knowledge-doc-safety">
                      <Shield size={13} />
                      Documentation only. Nothing here is run on your device.
                      Use examples only in systems you are authorized to manage.
                    </p>
                  </div>
                </div>
              </div>

              <div className="knowledge-doc-footer">
                <button
                  type="button"
                  disabled={!previous}
                  onClick={() => previous && navigate("previous", true)}
                >
                  <ArrowLeft size={14} /> Previous
                </button>
                <span>
                  <ArrowDown size={12} />
                  {preferences.autoAdvance
                    ? "Continue scrolling at the panel boundary to advance"
                    : "Automatic progression is disabled"}
                </span>
                <button
                  type="button"
                  disabled={!next}
                  onClick={() => next && navigate("next", true)}
                >
                  Next <ArrowRight size={14} />
                </button>
              </div>
            </>
          ) : (
            <div className="knowledge-doc-empty">
              <div className="knowledge-terminal-placeholder">
                <p><strong>reference@cybersecurityhub</strong>:~$ <span>Select a documented command</span></p>
                <pre>Examples and output are shown for reference only.</pre>
                <small>NO HOST CONNECTION · COMMANDS ARE NOT EXECUTED</small>
              </div>
              <div className="knowledge-doc-empty-note">
                <Shield size={14} /> Select a guide to preview its documentation here.
              </div>
            </div>
          )}
        </>
      )}

      </section>
    </>
  );
}
