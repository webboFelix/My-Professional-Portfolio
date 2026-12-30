"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Cloud,
  Command,
  FileCode2,
  FlaskConical,
  Globe2,
  History,
  Home,
  Layers3,
  LockKeyhole,
  Menu,
  Moon,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Star,
  Sun,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import {
  listCheatsheetDisciplines,
  searchCheatsheets,
  type CheatsheetDiscipline,
  type CheatsheetSearchResult,
} from "@/lib/cheatsheets";
import { useKnowledgeStatus } from "./KnowledgeStatusContext";
import { DisciplineIcon } from "@/components/icons/DisciplineIcon";
import { TechnologyIcon } from "@/components/icons/TechnologyIcon";
import { KnowledgeSearch } from "./KnowledgeSearch";
import { useKnowledgePreferences } from "./useKnowledgePreferences";

const cheatsheetViews = [
  { view: "all", label: "All Disciplines", icon: BookOpen },
  { view: "tools", label: "Popular Tools", icon: Wrench },
  { view: "commands", label: "Commands Index", icon: Command },
  { view: "configurations", label: "Configurations", icon: FileCode2 },
  { view: "tutorials", label: "Labs & Tutorials", icon: FlaskConical },
];

const secondaryNavigation = [
  { view: "tools", label: "Tools", icon: Wrench },
  { view: "resources", label: "Resources", icon: BookOpen },
  { view: "learning-paths", label: "Learning Paths", icon: Activity },
  { view: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { view: "recent", label: "History", icon: History },
  { view: "settings", label: "Settings", icon: Settings2 },
  { view: "about", label: "About", icon: CircleHelp },
];

function formatCount(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(value);
}

function statusLabel(status: "checking" | "online" | "offline") {
  if (status === "checking") return "Checking";
  return status === "online" ? "Online" : "Offline";
}

function disciplineMatchesQuery(discipline: CheatsheetDiscipline, query: string) {
  return [
    discipline.title,
    discipline.slug,
    discipline.description,
    ...discipline.tags,
    ...discipline.technologies,
  ]
    .join(" ")
    .toLowerCase()
    .includes(query);
}

export function KnowledgeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const health = useKnowledgeStatus();
  const {
    preferences,
    storageUnavailable,
    setTheme,
  } = useKnowledgePreferences();
  const [disciplines, setDisciplines] = useState<CheatsheetDiscipline[]>([]);
  const [loadError, setLoadError] = useState("");
  const [explorerCollapsed, setExplorerCollapsed] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [appNavOpen, setAppNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [disciplineQuery, setDisciplineQuery] = useState("");
  const [disciplineSearchResults, setDisciplineSearchResults] = useState<
    CheatsheetSearchResult[]
  >([]);
  const [disciplineSearchLoading, setDisciplineSearchLoading] = useState(false);
  const [disciplineSearchError, setDisciplineSearchError] = useState("");
  const [expandedDisciplineSlugs, setExpandedDisciplineSlugs] = useState<
    Set<string>
  >(() => new Set());
  const [cheatsheetsExpanded, setCheatsheetsExpanded] = useState(true);
  const routeView =
    searchParams.get("view") ||
    (pathname === "/cheatsheets" ? "dashboard" : "discipline");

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
            error instanceof Error
              ? error.message
              : "The reference catalog is unavailable.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const normalized = disciplineQuery.trim();
    if (normalized.length < 2) {
      setDisciplineSearchResults([]);
      setDisciplineSearchLoading(false);
      setDisciplineSearchError("");
      return;
    }

    const controller = new AbortController();
    setDisciplineSearchResults([]);
    setDisciplineSearchLoading(true);
    setDisciplineSearchError("");
    const timer = window.setTimeout(() => {
      void searchCheatsheets(normalized, controller.signal)
        .then((results) => setDisciplineSearchResults(results))
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return;
          setDisciplineSearchError(
            cause instanceof Error
              ? cause.message
              : "Published content search is unavailable.",
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setDisciplineSearchLoading(false);
        });
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [disciplineQuery]);

  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setAppNavOpen(false);
        setExplorerOpen(false);
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

  useEffect(() => {
    const compactLayout = window.matchMedia("(max-width: 1023px)");
    const closeDrawers = (event: MediaQueryListEvent) => {
      setAppNavOpen(false);
      setExplorerOpen(false);
      if (event.matches) setExplorerCollapsed(false);
    };

    compactLayout.addEventListener("change", closeDrawers);
    return () => compactLayout.removeEventListener("change", closeDrawers);
  }, []);

  const totals = useMemo(
    () =>
      disciplines.reduce(
        (counts, discipline) => ({
          commandReferences: counts.commandReferences + discipline.commandSectionCount,
          tools: counts.tools + discipline.toolCount,
          guides: counts.guides + discipline.guideCount,
          tutorials: counts.tutorials + (discipline.tutorialCount ?? 0),
          openSource: counts.openSource + (discipline.openSourceCount ?? 0),
        }),
        {
          commandReferences: 0,
          tools: 0,
          guides: 0,
          tutorials: 0,
          openSource: 0,
        },
      ),
    [disciplines],
  );
  const openSourcePercentage =
    totals.tools === 0
      ? "—"
      : `${Math.round((totals.openSource / totals.tools) * 100)}%`;
  const lastUpdated = useMemo(() => {
    const timestamps = disciplines
      .map((discipline) => Date.parse(discipline.updatedAt))
      .filter(Number.isFinite);
    return timestamps.length
      ? new Date(Math.max(...timestamps)).toLocaleDateString()
      : "Awaiting content";
  }, [disciplines]);

  const openView = useCallback(
    (view: string) => {
      setAppNavOpen(false);
      setExplorerOpen(false);
      if (view === "search") {
        setSearchOpen(true);
        return;
      }
      const target =
        view === "dashboard"
          ? "/cheatsheets"
          : `/cheatsheets?view=${encodeURIComponent(view)}`;
      router.push(target);
    },
    [router],
  );

  const openSearchResult = useCallback(() => setSearchOpen(false), []);
  const currentDisciplineSlug =
    pathname.startsWith("/cheatsheets/")
      ? decodeURIComponent(pathname.slice("/cheatsheets/".length))
      : "";
  const preferredDiscipline =
    disciplines.find((discipline) => /cloud/i.test(discipline.title)) ??
    disciplines[0];
  const activeDiscipline =
    disciplines.find((discipline) => discipline.slug === currentDisciplineSlug) ??
    (routeView === "dashboard" ? preferredDiscipline : undefined);
  const query = disciplineQuery.trim().toLowerCase();
  const searchResultsByDiscipline = useMemo(() => {
    const grouped = new Map<string, CheatsheetSearchResult[]>();
    for (const result of disciplineSearchResults) {
      const matches = grouped.get(result.disciplineSlug) ?? [];
      matches.push(result);
      grouped.set(result.disciplineSlug, matches);
    }
    return grouped;
  }, [disciplineSearchResults]);
  const filteredDisciplines = useMemo(
    () =>
      disciplines.filter(
        (discipline) =>
          !query ||
          disciplineMatchesQuery(discipline, query) ||
          searchResultsByDiscipline.has(discipline.slug),
      ),
    [disciplines, query, searchResultsByDiscipline],
  );
  const hasServiceAlert = health.api === "offline" || health.database === "offline";

  useEffect(() => {
    if (!activeDiscipline) return;
    setExpandedDisciplineSlugs((expanded) => {
      if (expanded.has(activeDiscipline.slug)) return expanded;
      return new Set(expanded).add(activeDiscipline.slug);
    });
  }, [activeDiscipline?.slug]);

  useEffect(() => {
    if (!query || filteredDisciplines.length === 0) return;
    setExpandedDisciplineSlugs((expanded) => {
      const next = new Set(expanded);
      filteredDisciplines.forEach((discipline) => next.add(discipline.slug));
      return next.size === expanded.size ? expanded : next;
    });
  }, [filteredDisciplines, query]);

  const renderWorkspaceLink = (
    item: (typeof cheatsheetViews)[number],
    selected: boolean,
  ) => {
    const Icon = item.icon;
    const count =
      item.view === "tools"
        ? disciplines.reduce((sum, itemDiscipline) => sum + itemDiscipline.toolCount, 0)
        : item.view === "commands"
          ? totals.commandReferences
          : item.view === "tutorials"
            ? totals.tutorials
            : null;
    return (
      <button
        type="button"
        key={item.view}
        onClick={() => openView(item.view)}
        aria-current={selected ? "page" : undefined}
        className={`knowledge-app-subnav-item ${selected ? "is-active" : ""}`}
      >
        <Icon size={13} aria-hidden="true" />
        <span>{item.label}</span>
        {count !== null && <small>{formatCount(count)}</small>}
      </button>
    );
  };

  return (
    <div className="knowledge-shell" data-knowledge-theme={preferences.theme}>
      {appNavOpen && (
        <button
          type="button"
          className="knowledge-app-backdrop"
          aria-label="Close main navigation"
          onClick={() => setAppNavOpen(false)}
        />
      )}
      {explorerOpen && (
        <button
          type="button"
          className="knowledge-explorer-backdrop"
          aria-label="Close discipline navigation"
          onClick={() => setExplorerOpen(false)}
        />
      )}
      <aside
        id="knowledge-main-navigation"
        className={`knowledge-app-sidebar ${appNavOpen ? "is-mobile-open" : ""}`}
        aria-label="CyberSecurityHub navigation"
      >
        <Link href="/cheatsheets" className="knowledge-app-brand">
          <span className="knowledge-app-logo">
            <Shield size={29} aria-hidden="true" />
            <LockKeyhole size={12} aria-hidden="true" />
          </span>
          <span className="knowledge-app-brand-name">CyberSecurityHub</span>
          <span className="knowledge-app-tagline">Hack · Defend · Secure</span>
        </Link>
        <button
          type="button"
          className="knowledge-app-drawer-close"
          onClick={() => setAppNavOpen(false)}
          aria-label="Close main navigation"
        >
          <X size={15} aria-hidden="true" />
          Close navigation
        </button>

        <nav className="knowledge-app-navigation" aria-label="Main">
          <button
            type="button"
            onClick={() => openView("dashboard")}
            aria-current={routeView === "dashboard" ? "page" : undefined}
            className={`knowledge-app-nav-item ${routeView === "dashboard" ? "is-active" : ""}`}
          >
            <Home size={15} aria-hidden="true" />
            <span>Dashboard</span>
          </button>

          <div className="knowledge-app-nav-group">
            <button
              type="button"
              onClick={() => setCheatsheetsExpanded((value) => !value)}
              aria-expanded={cheatsheetsExpanded}
              className={`knowledge-app-nav-item ${
                currentDisciplineSlug || routeView !== "dashboard" ? "is-active" : ""
              }`}
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>Cheatsheets</span>
              <ChevronDown
                size={13}
                className={cheatsheetsExpanded ? "is-rotated" : ""}
                aria-hidden="true"
              />
            </button>
            {cheatsheetsExpanded && (
              <div className="knowledge-app-subnav">
                {cheatsheetViews.map((item) =>
                  renderWorkspaceLink(
                    item,
                    routeView === item.view,
                  ),
                )}
              </div>
            )}
          </div>

          {secondaryNavigation.map(({ view, label, icon: Icon }) => {
            const active = routeView === view;
            return (
              <button
                type="button"
                key={view}
                onClick={() => openView(view)}
                aria-current={active ? "page" : undefined}
                className={`knowledge-app-nav-item ${active ? "is-active" : ""}`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
                {view === "learning-paths" && (
                  <small className="knowledge-pro-badge">PRO</small>
                )}
              </button>
            );
          })}
        </nav>

        <div className="knowledge-app-status">
          <div className="knowledge-app-status-heading">
            <strong>System Status</strong>
            <span
              className={`knowledge-status-led ${
                hasServiceAlert
                  ? "is-offline"
                  : health.api === "checking" || health.database === "checking"
                    ? "is-checking"
                    : ""
              }`}
              aria-hidden="true"
            />
          </div>
          <StatusLine label="Frontend" status="online" />
          <StatusLine label="API" status={health.api} />
          <StatusLine label="Database" status={health.database} />
          <div className="knowledge-status-divider" />
          <StatusMetric label="Command references" value={formatCount(totals.commandReferences)} />
          <StatusMetric label="Categories" value={disciplines.length} />
          <StatusMetric label="Last updated" value={lastUpdated} />
        </div>

        <div className="knowledge-security-callout">
          <ShieldCheck size={23} aria-hidden="true" />
          <span>
            <strong>Security First</strong>
            <small>Build Skills. Stay Ahead.</small>
          </span>
        </div>
        <div className="knowledge-app-circuit-art" aria-hidden="true">
          <Globe2 size={54} strokeWidth={0.8} />
          <span>DEFENSIVE KNOWLEDGE · RESPONSIBLE USE</span>
        </div>
      </aside>

      <div className="knowledge-app-content">
        <header className="knowledge-header">
          <div className="knowledge-toolbar">
            <button
              type="button"
              className="knowledge-mobile-menu"
              onClick={() => {
                setExplorerOpen(false);
                setAppNavOpen((value) => !value);
              }}
              aria-label={appNavOpen ? "Close main navigation" : "Open main navigation"}
              aria-expanded={appNavOpen}
              aria-controls="knowledge-main-navigation"
            >
              {appNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <button
              type="button"
              className="knowledge-mobile-explorer-toggle"
              onClick={() => {
                setAppNavOpen(false);
                setExplorerOpen((value) => !value);
              }}
              aria-label={explorerOpen ? "Close discipline navigation" : "Open discipline navigation"}
              aria-expanded={explorerOpen}
              aria-controls="knowledge-discipline-navigation"
            >
              {explorerOpen ? (
                <X size={17} aria-hidden="true" />
              ) : (
                <Layers3 size={17} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="knowledge-global-search"
              onClick={() => setSearchOpen(true)}
              aria-label="Open knowledge search"
            >
              <Search size={18} aria-hidden="true" />
              <span>Search for commands, tools, or topics...</span>
              <kbd>Ctrl + K</kbd>
            </button>
            <div className="knowledge-toolbar-actions">
              <button
                type="button"
                className="knowledge-toolbar-icon"
                onClick={() => setTheme(preferences.theme === "dark" ? "light" : "dark")}
                aria-label={`Switch to ${preferences.theme === "dark" ? "light" : "dark"} theme`}
                title="Toggle theme"
              >
                {preferences.theme === "dark" ? (
                  <Sun size={17} aria-hidden="true" />
                ) : (
                  <Moon size={17} aria-hidden="true" />
                )}
              </button>
              <Link
                href="/"
                className="knowledge-toolbar-home"
                aria-label="Return to the portfolio homepage"
                title="Back to portfolio"
              >
                <Home size={15} aria-hidden="true" />
                <span>Portfolio</span>
              </Link>
            </div>
          </div>

          <div className="knowledge-brand-row">
            <div className="knowledge-hero-art" aria-hidden="true">
              <div className="knowledge-hood">
                <div className="knowledge-hood-face">
                  <ShieldCheck size={35} strokeWidth={1.4} />
                </div>
              </div>
              <div className="knowledge-hero-map" />
              <span className="knowledge-hero-scanline" />
            </div>
            <div className="knowledge-brand-copy">
              <h1 className="knowledge-brand-title">
                Cyber<span>SecurityHub</span>
              </h1>
              <p className="knowledge-brand-subtitle">
                The Ultimate Cybersecurity Cheatsheet &amp; Reference
              </p>
              <div className="knowledge-brand-tags">
                {["Commands", "Configurations", "Tutorials", "Best Practices", "Real-World Labs"].map((item) => (
                  <span key={item}><Check size={12} aria-hidden="true" /> {item}</span>
                ))}
              </div>
            </div>
            <div className="knowledge-brand-quote">
              <div>
                <span>“Knowledge is your</span>
                <strong>strongest firewall.”</strong>
                <small>— Felix Webbo</small>
              </div>
              <span className="knowledge-quote-shield">
                <ShieldCheck size={42} strokeWidth={1.2} aria-hidden="true" />
              </span>
            </div>
          </div>

          <div className="knowledge-stat-grid" aria-label="Knowledge base statistics">
            <StatCard label="Command references" value={totals.commandReferences} icon={<Terminal size={19} />} />
            <StatCard label="Disciplines" value={disciplines.length} icon={<Cloud size={19} />} />
            <StatCard label="Tools" value={totals.tools} icon={<Wrench size={19} />} />
            <StatCard label="Guides & Tutorials" value={totals.guides} icon={<BookOpen size={19} />} />
            <StatCard label="Labs & Exercises" value={totals.tutorials} icon={<FlaskConical size={19} />} />
            <StatCard label="Open Source" value={openSourcePercentage} icon={<Star size={19} />} />
          </div>
        </header>

        <div className="knowledge-layout">
          <aside
            id="knowledge-discipline-navigation"
            className={`knowledge-sidebar ${explorerCollapsed ? "is-collapsed" : ""} ${
              explorerOpen ? "is-mobile-open" : ""
            }`}
            aria-label="Discipline explorer"
          >
            <div className="knowledge-sidebar-head">
              {!explorerCollapsed && (
                <span className="knowledge-sidebar-title">
                  <Layers3 size={17} aria-hidden="true" />
                  Disciplines
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (window.matchMedia("(max-width: 1023px)").matches) {
                    setExplorerOpen(false);
                  } else {
                    setExplorerCollapsed((value) => !value);
                  }
                }}
                aria-label={
                  explorerOpen
                    ? "Close discipline explorer"
                    : explorerCollapsed
                      ? "Expand discipline explorer"
                      : "Collapse discipline explorer"
                }
                title={
                  explorerOpen
                    ? "Close discipline navigation"
                    : explorerCollapsed
                      ? "Expand explorer"
                      : "Collapse explorer"
                }
              >
                {explorerOpen ? (
                  <X size={15} />
                ) : explorerCollapsed ? (
                  <ChevronRight size={15} />
                ) : (
                  <ChevronLeft size={15} />
                )}
              </button>
            </div>
            {!explorerCollapsed && (
              <label className="knowledge-sidebar-search">
                <Search size={14} aria-hidden="true" />
                <input
                  type="search"
                  value={disciplineQuery}
                  onChange={(event) => setDisciplineQuery(event.target.value)}
                  placeholder="Search disciplines..."
                  aria-label="Search disciplines"
                />
              </label>
            )}
            <nav aria-label="Cybersecurity disciplines" className="knowledge-discipline-nav">
              {filteredDisciplines.map((discipline) => {
                const active = activeDiscipline?.slug === discipline.slug;
                const expanded = expandedDisciplineSlugs.has(discipline.slug);
                const sectionResults =
                  searchResultsByDiscipline
                    .get(discipline.slug)
                    ?.filter((result) => result.type !== "discipline") ?? [];
                const matchingTechnologies = query
                  ? discipline.technologies.filter((technology) =>
                      technology.toLowerCase().includes(query),
                    )
                  : discipline.technologies;
                const showAllTechnologies =
                  !query ||
                  (disciplineMatchesQuery(discipline, query) &&
                    matchingTechnologies.length === 0);
                const visibleTechnologies = showAllTechnologies
                  ? discipline.technologies
                  : matchingTechnologies;
                return (
                  <div className={`knowledge-discipline-item ${active ? "is-active" : ""}`} key={discipline.id}>
                    <div className="knowledge-discipline-row">
                      <Link
                        href={`/cheatsheets/${encodeURIComponent(discipline.slug)}`}
                        onClick={() => {
                          setAppNavOpen(false);
                          setExplorerOpen(false);
                        }}
                        aria-current={currentDisciplineSlug === discipline.slug ? "page" : undefined}
                        title={explorerCollapsed ? discipline.title : undefined}
                        className="knowledge-discipline-link"
                      >
                        <DisciplineIcon
                          name={discipline.icon}
                          slug={discipline.slug}
                          size={14}
                        />
                        {!explorerCollapsed && <span className="truncate">{discipline.title}</span>}
                        {!explorerCollapsed && <small>{formatCount(discipline.commandSectionCount)}</small>}
                      </Link>
                      {!explorerCollapsed && discipline.technologies.length > 0 && (
                        <button
                          type="button"
                          className={`knowledge-discipline-toggle ${expanded ? "is-expanded" : ""}`}
                          aria-label={`${expanded ? "Collapse" : "Expand"} ${discipline.title}`}
                          aria-expanded={expanded}
                          onClick={() =>
                            setExpandedDisciplineSlugs((current) => {
                              const next = new Set(current);
                              if (next.has(discipline.slug)) next.delete(discipline.slug);
                              else next.add(discipline.slug);
                              return next;
                            })
                          }
                        >
                          <ChevronDown size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {!explorerCollapsed && expanded && (
                      <div className="knowledge-discipline-children">
                        {visibleTechnologies.map((technology) => {
                          return (
                            <Link
                              key={technology}
                              href={`/cheatsheets/${encodeURIComponent(discipline.slug)}?technology=${encodeURIComponent(technology)}`}
                              className="knowledge-discipline-child"
                            >
                              <TechnologyIcon name={technology} size={11} />
                              <span>{technology}</span>
                            </Link>
                          );
                        })}
                        {sectionResults.map((result) => {
                          return (
                            <Link
                              key={result.id ?? result.slug}
                              href={`/cheatsheets/${encodeURIComponent(result.disciplineSlug)}?section=${encodeURIComponent(result.id ?? "")}`}
                              className="knowledge-discipline-child"
                              title={result.description}
                            >
                              <TechnologyIcon
                                name={result.platform || result.type}
                                size={11}
                              />
                              <span>{result.title}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              {disciplineSearchLoading && !explorerCollapsed && (
                <p className="knowledge-sidebar-empty" role="status">
                  Searching published content…
                </p>
              )}
              {filteredDisciplines.length === 0 &&
                !disciplineSearchLoading &&
                !explorerCollapsed && (
                  <p className="knowledge-sidebar-empty">
                    No matching disciplines or published content.
                  </p>
                )}
              {disciplineSearchError && !explorerCollapsed && (
                <p className="knowledge-sidebar-error" role="status">
                  Published content search failed: {disciplineSearchError}
                </p>
              )}
              {loadError && !explorerCollapsed && (
                <p className="knowledge-sidebar-error" role="status">
                  Catalog unavailable
                </p>
              )}
            </nav>
          </aside>

          <main className="knowledge-main">
            {loadError && (
              <div className="knowledge-api-error" role="status">
                <span>Catalog connection unavailable:</span> {loadError}
              </div>
            )}
            {storageUnavailable && (
              <div className="knowledge-storage-warning" role="status">
                Browser storage is unavailable. Favorites, reading history, and preferences will not persist.
              </div>
            )}
            {children}
          </main>
        </div>

        <footer className="knowledge-footer">
          <span>© {new Date().getFullYear()} CyberSecurityHub</span>
          <span>Learn <i /> Practice <i /> Secure</span>
          <span>Documentation only · no command execution</span>
        </footer>
      </div>

      <KnowledgeSearch open={searchOpen} onClose={openSearchResult} />
    </div>
  );
}

function StatusLine({
  label,
  status,
}: {
  label: string;
  status: "checking" | "online" | "offline";
}) {
  return (
    <div className="knowledge-status-line">
      <span>{label}</span>
      <span className={`knowledge-status-value is-${status}`}>
        <i aria-hidden="true" />
        {statusLabel(status)}
      </span>
    </div>
  );
}

function StatusMetric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="knowledge-status-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
}) {
  return (
    <div className="knowledge-stat-card">
      <span className="knowledge-stat-icon">{icon}</span>
      <span className="knowledge-stat-value">
        {typeof value === "number" ? formatCount(value) : value}
      </span>
      <span className="knowledge-stat-label">{label}</span>
    </div>
  );
}
