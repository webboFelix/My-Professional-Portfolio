"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import {
  searchCheatsheets,
  type CheatsheetSearchResult,
} from "@/lib/cheatsheets";
import { useKnowledgePreferences } from "./useKnowledgePreferences";

const categories = [
  { value: "all", label: "All" },
  { value: "command", label: "Commands" },
  { value: "tool", label: "Tools" },
  { value: "configuration", label: "Configurations" },
  { value: "guides", label: "Guides" },
];

const platforms = [
  "All platforms",
  "Linux",
  "Windows",
  "AWS",
  "Azure",
  "Google Cloud",
  "macOS",
];

function HighlightedText({ text, query }: { text: string; query: string }) {
  const index = text.toLowerCase().indexOf(query.toLowerCase().trim());
  if (!query.trim() || index < 0) return <>{text}</>;
  const end = index + query.trim().length;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-cyan-300/20 text-cyan-100">
        {text.slice(index, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

function categoryMatches(result: CheatsheetSearchResult, category: string) {
  if (category === "all") return true;
  if (category === "guides") {
    return ["procedure", "topic", "tutorial", "learning_path", "discipline"].includes(
      result.type,
    );
  }
  return result.type === category;
}

export function KnowledgeSearch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { preferences, recordSearch } = useKnowledgePreferences();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CheatsheetSearchResult[]>([]);
  const [category, setCategory] = useState("all");
  const [platform, setPlatform] = useState("All platforms");
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const visibleResults = useMemo(
    () =>
      results.filter(
        (result) =>
          categoryMatches(result, category) &&
          (platform === "All platforms" ||
            (result.platform || "").toLowerCase().includes(platform.toLowerCase())),
      ),
    [category, platform, results],
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    const normalized = query.trim();
    if (!open || normalized.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void searchCheatsheets(normalized, controller.signal)
        .then((items) => {
          setResults(items);
          setError("");
          setLoading(false);
          setActiveIndex(0);
        })
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return;
          setError(
            cause instanceof Error
              ? cause.message
              : "Search is temporarily unavailable.",
          );
          setLoading(false);
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown" && visibleResults.length > 0) {
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, visibleResults.length - 1));
      } else if (event.key === "ArrowUp" && visibleResults.length > 0) {
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
      } else if (event.key === "Enter" && visibleResults[activeIndex]) {
        event.preventDefault();
        openResult(visibleResults[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, onClose, open, visibleResults]);

  const openResult = (result: CheatsheetSearchResult) => {
    recordSearch(query);
    onClose();
    if (result.type === "discipline") {
      router.push(`/cheatsheets/${encodeURIComponent(result.disciplineSlug)}`);
      return;
    }
    const sectionQuery = result.id
      ? `?section=${encodeURIComponent(result.id)}`
      : "";
    router.push(
      `/cheatsheets/${encodeURIComponent(result.disciplineSlug)}${sectionQuery}`,
    );
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter") {
      event.preventDefault();
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[160] flex items-start justify-center bg-[#02060b]/80 px-3 pt-[8vh] backdrop-blur-md sm:px-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Search cybersecurity knowledge"
        className="knowledge-search-dialog w-full max-w-3xl overflow-hidden rounded-2xl border border-cyan-300/25 bg-[#07111b] shadow-[0_24px_100px_rgba(0,212,255,0.12)]"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
          <Search size={20} className="shrink-0 text-cyan-300" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setResults([]);
              setError("");
              setActiveIndex(0);
              setLoading(next.trim().length >= 2);
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Search commands, tools, protocols, errors..."
            aria-label="Search commands, tools, and guides"
            aria-controls="knowledge-search-results"
            aria-expanded={visibleResults.length > 0}
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-white outline-none placeholder:text-slate-600"
          />
          <kbd className="hidden rounded border border-white/10 px-2 py-1 font-mono text-[10px] text-slate-500 sm:block">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Search category">
            {categories.map((item) => (
              <button
                type="button"
                key={item.value}
                onClick={() => setCategory(item.value)}
                aria-pressed={category === item.value}
                className={`rounded-full border px-3 py-1 text-[10px] transition ${
                  category === item.value
                    ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-100"
                    : "border-white/10 text-slate-500 hover:text-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 text-[10px] text-slate-500">
            Platform
            <select
              value={platform}
              onChange={(event) => setPlatform(event.target.value)}
              className="rounded border border-white/10 bg-[#0b1622] px-2 py-1 text-xs text-slate-200"
            >
              {platforms.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>

        <div
          id="knowledge-search-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-[58vh] overflow-y-auto p-2 sm:p-3"
        >
          {query.trim().length < 2 ? (
            <div className="p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                {preferences.searchHistory.length ? "Recent searches" : "Search the reference"}
              </p>
              {preferences.searchHistory.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {preferences.searchHistory.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => {
                        setQuery(item);
                        setLoading(item.length >= 2);
                      }}
                      className="rounded-lg border border-white/10 px-3 py-2 font-mono text-xs text-slate-300 hover:border-cyan-300/30 hover:text-cyan-100"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-5 text-xs text-slate-600">
                Search titles, documentation, code, platform names, and tags.
              </p>
            </div>
          ) : loading ? (
            <p className="p-6 text-center font-mono text-xs text-cyan-200" role="status">
              Searching the knowledge index…
            </p>
          ) : error ? (
            <p className="p-6 text-center text-sm text-rose-300" role="alert">
              {error}
            </p>
          ) : visibleResults.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No matching published references. Try another spelling or filter.
            </p>
          ) : (
            <div className="space-y-1">
              {visibleResults.map((result, index) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  key={`${result.type}:${result.id ?? result.slug}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => openResult(result)}
                  className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition ${
                    index === activeIndex
                      ? "bg-cyan-300/[0.09] ring-1 ring-cyan-300/20"
                      : "hover:bg-white/[0.035]"
                  }`}
                >
                  <span className="mt-0.5 min-w-20 rounded border border-cyan-300/15 px-2 py-1 text-center font-mono text-[9px] uppercase tracking-wide text-cyan-200">
                    {result.type.replace("_", " ")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-100">
                      <HighlightedText text={result.title} query={query} />
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-500">
                      <HighlightedText text={result.description} query={query} />
                    </span>
                    <span className="mt-2 block font-mono text-[10px] text-slate-600">
                      {result.disciplineTitle || result.disciplineSlug}
                      {result.platform ? ` · ${result.platform}` : ""}
                    </span>
                  </span>
                  <span className="hidden items-center gap-1 font-mono text-[10px] text-slate-600 sm:flex">
                    <ArrowUp size={12} aria-hidden="true" />
                    <ArrowDown size={12} aria-hidden="true" />
                    Enter
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-3 font-mono text-[10px] text-slate-600 sm:px-5">
          <span>Search is read-only · commands are never executed</span>
          <span>CTRL K / ⌘ K</span>
        </div>
      </section>
    </div>
  );
}
