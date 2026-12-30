"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Search, X } from "lucide-react";
import {
  getIconCategories,
  getIconCategoriesForKey,
  getIconDefinition,
  isIconKey,
  recommendIconRegistry,
  searchIconRegistry,
  type IconCategoryKey,
  type IconKey,
} from "./IconRegistry";
import { IconFallback } from "./IconFallback";
import { TechnologyIcon } from "./TechnologyIcon";

interface IconPickerProps {
  value: string;
  defaultKey: IconKey;
  title: string;
  description: string;
  onChange: (value: string) => void;
}

const maxVisibleResults = 48;

export function IconPicker({
  value,
  defaultKey,
  title,
  description,
  onChange,
}: IconPickerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<IconCategoryKey | "all">("all");
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const categories = getIconCategories();
  const selected = isIconKey(value)
    ? { key: value, definition: getIconDefinition(value) }
    : undefined;
  const recommendations = useMemo(
    () => recommendIconRegistry(title, description, 5),
    [description, title],
  );
  const results = useMemo(() => {
    if (!query.trim() && category === "all") return [];
    return searchIconRegistry(query)
      .filter(
        ({ key }) =>
          category === "all" ||
          getIconCategoriesForKey(key).some((item) => item.id === category),
      )
      .slice(0, maxVisibleResults);
  }, [category, query]);
  const groupedResults = useMemo(
    () =>
      categories.flatMap((item) => {
        const icons = results.filter(({ key }) =>
          category === "all"
            ? getIconCategoriesForKey(key)[0]?.id === item.id
            : item.id === category,
        );
        return icons.length ? [{ category: item, icons }] : [];
      }),
    [categories, category, results],
  );

  useEffect(() => {
    if (open) {
      searchRef.current?.focus();
    } else if (wasOpen.current) {
      triggerRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  const closePicker = () => {
    setOpen(false);
    setQuery("");
    setCategory("all");
  };

  const chooseIcon = (key: IconKey) => {
    onChange(key);
    closePicker();
  };

  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closePicker();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const unavailableValue = value && !selected;

  return (
    <section
      aria-labelledby="discipline-icon-label"
      className="space-y-3 rounded-xl border border-slate-700/70 bg-slate-950/40 p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {selected ? (
            <TechnologyIcon
              name={selected.key}
              size={28}
              decorative={false}
              label={selected.definition.label}
            />
          ) : (
            <IconFallback size={28} label="Default fallback" decorative={false} />
          )}
          <div className="min-w-0">
            <h3
              id="discipline-icon-label"
              className="text-sm font-semibold text-slate-100"
            >
              Discipline icon
            </h3>
            <p className="truncate text-xs text-slate-400">
              {selected
                ? `${selected.definition.label} · ${selected.key} · ${selected.definition.library} · ${selected.definition.color}`
                : unavailableValue
                  ? `Unavailable saved key “${value}” · using fallback`
                  : "No icon selected · a suitable fallback will be used"}
            </p>
          </div>
          {selected && (
            <span
              className="size-4 shrink-0 rounded-full border border-white/30"
              style={{ backgroundColor: selected.definition.color }}
              title={`Registry brand color ${selected.definition.color}`}
              aria-label={`Brand color ${selected.definition.color}`}
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
            onClick={() => onChange("")}
            disabled={!value}
          >
            <X className="mr-1 inline" size={13} aria-hidden="true" />
            Clear
          </button>
          <button
            type="button"
            className="rounded-lg border border-cyan-800/80 px-3 py-2 text-xs text-cyan-200 transition hover:border-cyan-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
            onClick={() => onChange(defaultKey)}
            disabled={value === defaultKey}
          >
            <RotateCcw className="mr-1 inline" size={13} aria-hidden="true" />
            Restore default
          </button>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg border border-cyan-500/50 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Browse icon library
          </button>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Suggested for {title.trim() || "this discipline"}
        </p>
        <div className="flex flex-wrap gap-2">
          {recommendations.map(({ key, definition }) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              aria-pressed={value === key}
              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                value === key
                  ? "border-cyan-400/70 bg-cyan-500/10 text-cyan-100"
                  : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600"
              }`}
            >
              <TechnologyIcon name={key} size={17} />
              {definition.label}
            </button>
          ))}
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePicker();
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="icon-picker-title"
            onKeyDown={handleDialogKeyDown}
            className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-cyan-300/25 bg-[#07111f] shadow-2xl shadow-black/60 sm:rounded-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-5">
              <div>
                <h4 id="icon-picker-title" className="font-semibold text-white">
                  Choose a discipline icon
                </h4>
                <p className="mt-1 text-xs text-slate-400">
                  Search by brand, technology, operating system, security tool,
                  identifier, or alias.
                </p>
              </div>
              <button
                type="button"
                onClick={closePicker}
                aria-label="Close icon picker"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <X size={18} />
              </button>
            </header>

            <div className="grid gap-2 border-b border-white/10 p-3 sm:grid-cols-[minmax(0,1fr)_13rem] sm:px-5">
              <label className="relative block">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  size={15}
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Try Linux, AWS, Wireshark, or firewall"
                  aria-label="Search discipline icons"
                  className="control-input w-full pl-9"
                />
              </label>
              <label className="sr-only" htmlFor="icon-category-filter">
                Filter icons by category
              </label>
              <select
                id="icon-category-filter"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as IconCategoryKey | "all")
                }
                className="control-input w-full"
              >
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {!query.trim() && category === "all" ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">
                Search the registry or choose a category to browse its icons.
              </p>
            ) : results.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400" role="status">
                No registered icons match that search. Try another keyword or use
                the suggested fallback.
              </p>
            ) : (
              <div
                className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-5"
                aria-live="polite"
              >
                <p className="sr-only" role="status">
                  Showing {results.length} icon results.
                </p>
                {groupedResults.map(({ category: group, icons }) => (
                  <section key={group.id} aria-labelledby={`icon-group-${group.id}`}>
                    <h5
                      id={`icon-group-${group.id}`}
                      className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300/80"
                    >
                      {group.label}
                    </h5>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {icons.map(({ key, definition }) => (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={value === key}
                          onClick={() => chooseIcon(key)}
                          className={`flex min-w-0 items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                            value === key
                              ? "border-cyan-500/70 bg-cyan-500/10"
                              : "border-white/[0.05] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]"
                          }`}
                        >
                          <TechnologyIcon name={key} size={22} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-slate-100">
                              {definition.label}
                            </span>
                            <code className="block truncate text-[10px] text-slate-500">
                              {key}
                            </code>
                          </span>
                          <span
                            className="size-3 shrink-0 rounded-full border border-white/20"
                            style={{ backgroundColor: definition.color }}
                            title={definition.color}
                            aria-hidden="true"
                          />
                          <span className="shrink-0 text-[9px] uppercase tracking-wide text-slate-500">
                            {definition.library}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
                {results.length === maxVisibleResults && (
                  <p className="text-center text-[11px] text-slate-500">
                    Refine your search to see more results.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
