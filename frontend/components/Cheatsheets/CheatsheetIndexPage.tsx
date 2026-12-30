"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Command,
  Search,
  Copy,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Globe2,
  ListFilter,
  Shield,
  Star,
  Wrench,
} from "lucide-react";
import {
  listCheatsheetDisciplines,
  listCheatsheetEntries,
  type CheatsheetDiscipline,
  type CheatsheetKind,
  type CheatsheetListEntry,
} from "@/lib/cheatsheets";
import { DisciplineIcon } from "@/components/icons/DisciplineIcon";
import { TechnologyIcon } from "@/components/icons/TechnologyIcon";
import { resolveIcon } from "@/components/icons/IconRegistry";
import {
  type SavedKnowledgeItem,
  useKnowledgePreferences,
} from "./useKnowledgePreferences";

const viewKinds: Record<string, CheatsheetKind | undefined> = {
  tools: "tool",
  commands: "command",
  configurations: "configuration",
  tutorials: "tutorial",
  "learning-paths": "learning_path",
};

const viewTitles: Record<string, string> = {
  tools: "Popular Tools",
  commands: "Commands Index",
  configurations: "Configurations",
  tutorials: "Labs & Tutorials",
  resources: "Official Resources",
  "learning-paths": "Learning Paths",
  favorites: "Favorites",
  bookmarks: "Bookmarks",
  recent: "Recently Viewed",
  copied: "Recently Copied",
  settings: "Knowledge Settings",
  about: "About this reference",
};

export function CheatsheetIndexPage({ initialView }: { initialView: string }) {
  const view = initialView;
  const [disciplines, setDisciplines] = useState<CheatsheetDiscipline[]>([]);
  const [loadError, setLoadError] = useState("");
  const [entries, setEntries] = useState<CheatsheetListEntry[]>([]);
  const [loadedKind, setLoadedKind] = useState<CheatsheetKind | "">("");
  const [page, setPage] = useState(1);
  const [totalEntries, setTotalEntries] = useState(0);
  const [entryError, setEntryError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const {
    preferences,
    setAutoAdvance,
    setTheme,
    clearHistory,
    hydrated,
  } = useKnowledgePreferences();

  useEffect(() => {
    let active = true;
    void listCheatsheetDisciplines()
      .then((items) => {
        if (active) {
          setDisciplines(items);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "The catalog is unavailable.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const kind = viewKinds[view];
    if (!kind) return;
    void listCheatsheetEntries(kind)
      .then((result) => {
        if (active) {
          setEntries(result.items);
          setTotalEntries(result.total);
          setPage(1);
          setLoadedKind(kind);
          setEntryError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setEntryError(
            error instanceof Error
              ? error.message
              : "The requested index is unavailable.",
          );
          setLoadedKind(kind);
        }
      });
    return () => {
      active = false;
    };
  }, [view]);

  const totals = useMemo(
    () =>
      disciplines.reduce(
        (value, discipline) => ({
          sections: value.sections + discipline.sectionCount,
          codeBlocks: value.codeBlocks + discipline.commandCount,
          tools: value.tools + discipline.toolCount,
          configurations: value.configurations + discipline.configurationCount,
        }),
        { sections: 0, codeBlocks: 0, tools: 0, configurations: 0 },
      ),
    [disciplines],
  );
  const savedItems = useMemo(() => {
    if (view === "favorites") return preferences.favorites;
    if (view === "bookmarks") return preferences.bookmarks;
    if (view === "recent") return preferences.recentlyViewed;
    if (view === "copied") return preferences.recentlyCopied;
    return [];
  }, [preferences, view]);

  const loadMore = async () => {
    const kind = viewKinds[view];
    if (!kind) return;
    try {
      const result = await listCheatsheetEntries(kind, page + 1);
      setEntries((current) => [...current, ...result.items]);
      setPage(page + 1);
    } catch (error) {
      setEntryError(
        error instanceof Error ? error.message : "Could not load more references.",
      );
    }
  };

  const copyCode = async (item: SavedKnowledgeItem) => {
    if (!item.code) return;
    try {
      await navigator.clipboard.writeText(item.code);
      setCopiedKey(item.key);
      window.setTimeout(() => setCopiedKey(""), 1500);
    } catch {
      setCopiedKey(`failed:${item.key}`);
      window.setTimeout(() => setCopiedKey(""), 2000);
    }
  };

  const selectedKind = viewKinds[view];
  const isLoadingEntries = Boolean(selectedKind && loadedKind !== selectedKind);

  return (
    <div className="knowledge-index">
      {view === "all" ? (
        <section className="knowledge-index-hero">
          <div className="knowledge-index-hero-copy">
            <span className="knowledge-eyebrow">
              <span className="knowledge-live-dot" />
              Practical reference · reviewed content
            </span>
            <h1>
              Security knowledge,
              <span> built for the work.</span>
            </h1>
            <p>
              Find field-ready procedures, safe command references, configuration
              checks, and learning guides across core cybersecurity disciplines.
            </p>
            <div className="knowledge-hero-tags">
              <span><Shield size={13} /> Defensive first</span>
              <span><Code2 size={13} /> Copyable examples</span>
              <span><Search size={13} /> Searchable guides</span>
            </div>
          </div>
          <div className="knowledge-index-hero-mark" aria-hidden="true">
            <div className="knowledge-orbit orbit-one" />
            <div className="knowledge-orbit orbit-two" />
            <Shield size={74} strokeWidth={1} />
            <span>FIELD NOTES / 01</span>
          </div>
        </section>
      ) : (
        <header className="knowledge-view-header">
          <span className="knowledge-eyebrow">KNOWLEDGE INDEX</span>
          <h1>{viewTitles[view] || "Cybersecurity Knowledge"}</h1>
          <p>
            Browse saved references and published documentation from the
            cybersecurity knowledge base.
          </p>
        </header>
      )}

      {loadError && (
        <div className="knowledge-inline-error" role="alert">
          The published catalog could not be loaded: {loadError}
        </div>
      )}

      {view === "all" && (
        <>
          <div className="knowledge-section-heading">
            <div>
              <span className="knowledge-eyebrow">EXPLORE BY DOMAIN</span>
              <h2>Disciplines</h2>
            </div>
            <span className="knowledge-count-pill">{disciplines.length} available</span>
          </div>
          <div className="knowledge-discipline-grid">
            {disciplines.map((discipline) => (
              <DisciplineCard key={discipline.id} discipline={discipline} />
            ))}
          </div>
          {disciplines.length === 0 && !loadError && (
            <div className="knowledge-empty-state">
              <BookOpen size={24} />
              <h2>Reference content is being prepared</h2>
              <p>
                Published guides will appear here after the initial knowledge
                catalog is seeded.
              </p>
            </div>
          )}
          <div className="knowledge-index-footnote">
            <Activity size={14} />
            <span>
              {totals.sections} subsections · {totals.codeBlocks} code blocks ·{" "}
              {totals.tools} tool references · {totals.configurations} configuration guides
            </span>
          </div>
        </>
      )}

      {selectedKind && (
        <section>
          <div className="knowledge-section-heading">
            <div>
              <span className="knowledge-eyebrow">FILTERED REFERENCE</span>
              <h2>{viewTitles[view] || view}</h2>
            </div>
            <span className="knowledge-count-pill">{totalEntries} entries</span>
          </div>
          {entryError && <p className="knowledge-inline-error" role="alert">{entryError}</p>}
          {isLoadingEntries ? (
            <LoadingRows />
          ) : entries.length ? (
            <>
              <div className="knowledge-entry-list">
                {entries.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} />
                ))}
              </div>
              {entries.length < totalEntries && (
                <button type="button" className="knowledge-load-more" onClick={() => void loadMore()}>
                  Load more references <ArrowRight size={15} />
                </button>
              )}

              {view === "resources" && (
                <section>
                  <div className="knowledge-section-heading">
                    <div>
                      <span className="knowledge-eyebrow">VERIFIED EXTERNAL REFERENCES</span>
                      <h2>Official Resources</h2>
                    </div>
                    <span className="knowledge-count-pill">
                      {disciplines.reduce((count, item) => count + item.resources.length, 0)} links
                    </span>
                  </div>
                  <div className="knowledge-entry-list">
                    {disciplines.flatMap((discipline) =>
                      discipline.resources.map((resource) => (
                        <a
                          className="knowledge-entry-card"
                          href={resource.url}
                          key={`${discipline.id}:${resource.url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <div className="knowledge-entry-icon"><Globe2 size={17} /></div>
                          <div className="knowledge-entry-copy">
                            <span className="knowledge-entry-kicker">{discipline.title}</span>
                            <span className="knowledge-entry-title">{resource.title}</span>
                            <p>{new URL(resource.url).hostname}</p>
                          </div>
                          <ExternalLink size={15} aria-hidden="true" />
                        </a>
                      )),
                    )}
                  </div>
                </section>
              )}
            </>
          ) : (
            <EmptyView message="There are no published entries in this index yet." />
          )}
        </section>
      )}

      {["favorites", "bookmarks", "recent", "copied"].includes(view) && (
        <section>
          {savedItems.length ? (
            <div className="knowledge-entry-list">
              {savedItems.map((item) => (
                <article key={item.key} className="knowledge-entry-card">
                  <div className="knowledge-entry-icon">
                    {item.kind === "command" ? <Command size={17} /> : <Star size={17} />}
                  </div>
                  <div className="knowledge-entry-copy">
                    <span className="knowledge-entry-kicker">
                      {item.disciplineTitle} · {item.kind}
                    </span>
                    <Link href={item.href} className="knowledge-entry-title">
                      {item.title}
                    </Link>
                    <p>{item.description}</p>
                    {item.code && (
                      <pre className="knowledge-saved-code"><code>{item.code}</code></pre>
                    )}
                  </div>
                  <div className="knowledge-entry-actions">
                    {item.code && (
                      <button
                        type="button"
                        onClick={() => void copyCode(item)}
                        aria-label="Copy saved command"
                        className="knowledge-icon-button"
                      >
                        {copiedKey === item.key ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                    )}
                    <Link href={item.href} className="knowledge-icon-button" aria-label="Open reference">
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyView message={hydrated ? "Nothing saved here yet." : "Loading saved references…"} />
          )}
        </section>
      )}

      {view === "settings" && (
        <section className="knowledge-settings-card">
          <SettingRow
            title="Automatic subsection progression"
            description="Advance only when you continue scrolling at the bottom of the documentation panel."
          >
            <input
              type="checkbox"
              checked={preferences.autoAdvance}
              onChange={(event) => setAutoAdvance(event.target.checked)}
              aria-label="Enable automatic subsection progression"
              className="knowledge-checkbox"
            />
          </SettingRow>
          <SettingRow
            title="Workspace theme"
            description="Choose a dark terminal surface or a higher-contrast light reading surface."
          >
            <div className="knowledge-theme-choice">
              {(["dark", "light"] as const).map((theme) => (
                <button
                  type="button"
                  key={theme}
                  aria-pressed={preferences.theme === theme}
                  onClick={() => setTheme(theme)}
                >
                  {theme}
                </button>
              ))}
            </div>
          </SettingRow>
          <SettingRow
            title="Local reading history"
            description="Clears recently viewed, copied, and searched items from this browser only."
          >
            <button type="button" className="knowledge-secondary-button" onClick={clearHistory}>
              Clear local history
            </button>
          </SettingRow>
          <p className="knowledge-local-note">
            Preferences are stored in this browser only and are separate from administrator authentication.
          </p>
        </section>
      )}

      {view === "about" && (
        <section className="knowledge-about-card">
          <span className="knowledge-eyebrow">EDITORIAL & SAFETY MODEL</span>
          <h2>Documentation, not a command runner.</h2>
          <p>
            Code examples are shown for inspection and copying only. The site
            never executes shell commands on your device. Network assessment
            examples are limited to owned systems, loopback, or explicitly
            authorized environments.
          </p>
          <p>
            Guidance is version-sensitive. Verify provider and tool behavior
            against linked official documentation before applying changes.
            Destructive configuration work belongs in a reviewed change window
            with a tested rollback path.
          </p>
          <div className="knowledge-hero-tags">
            <span>HTTPS references</span><span>Least privilege</span><span>Authorized labs only</span>
          </div>
        </section>
      )}
    </div>
  );
}

function DisciplineCard({ discipline }: { discipline: CheatsheetDiscipline }) {
  return (
    <Link
      href={`/cheatsheets/${encodeURIComponent(discipline.slug)}`}
      className="knowledge-discipline-card"
    >
      <div className="knowledge-card-topline">
        <span className="knowledge-card-icon">
          <DisciplineIcon
            name={discipline.icon}
            slug={discipline.slug}
            size={20}
          />
        </span>
        <span className="knowledge-card-count">{discipline.sectionCount} topics</span>
      </div>
      <h3>{discipline.title}</h3>
      <p>{discipline.description}</p>
      <div className="knowledge-card-tags">
        {discipline.technologies.slice(0, 3).map((technology) => (
          <span key={technology}>
            <TechnologyIcon name={technology} size={12} />
            {technology}
          </span>
        ))}
      </div>
      <div className="knowledge-card-footer">
        <span>{discipline.commandSectionCount} command references</span>
        <ArrowRight size={15} aria-hidden="true" />
      </div>
    </Link>
  );
}

function EntryCard({ entry }: { entry: CheatsheetListEntry }) {
  const Icon =
    entry.kind === "command"
      ? Command
      : entry.kind === "tool"
        ? Wrench
        : entry.kind === "configuration"
          ? FileCode2
          : entry.kind === "tutorial"
            ? FlaskConical
            : entry.kind === "learning_path"
              ? Activity
              : ListFilter;
  const href = `/cheatsheets/${encodeURIComponent(entry.disciplineSlug)}?section=${encodeURIComponent(entry.id)}`;
  const platformIcon = resolveIcon(entry.platform);
  return (
    <Link href={href} className="knowledge-entry-card">
      <div className="knowledge-entry-icon">
        {platformIcon.isFallback ? (
          <Icon size={17} aria-hidden="true" />
        ) : (
          <TechnologyIcon name={entry.platform} size={17} />
        )}
      </div>
      <div className="knowledge-entry-copy">
        <span className="knowledge-entry-kicker">
          {entry.disciplineTitle} · {entry.platform}
        </span>
        <span className="knowledge-entry-title">{entry.title}</span>
        <p>{entry.summary}</p>
        <div className="knowledge-card-tags">
          {entry.tags.slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
        </div>
      </div>
      <div className="knowledge-entry-meta">
        {entry.commandCount > 0 && <span>{entry.commandCount} code blocks</span>}
        <ArrowRight size={16} aria-hidden="true" />
      </div>
    </Link>
  );
}

function EmptyView({ message }: { message: string }) {
  return (
    <div className="knowledge-empty-state">
      <BookOpen size={22} />
      <p>{message}</p>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3" aria-label="Loading references">
      {[0, 1, 2].map((value) => (
        <div key={value} className="knowledge-loading-row" />
      ))}
    </div>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="knowledge-setting-row">
      <div><h3>{title}</h3><p>{description}</p></div>
      {children}
    </div>
  );
}
