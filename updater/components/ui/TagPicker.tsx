"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Plus, Tag, X } from "lucide-react";

interface TagPickerProps {
  label: string;
  value: string[];
  suggestions?: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  suggestionError?: string;
  formatNewValue?: (value: string) => string;
}

function normalizeTag(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function TagPicker({
  label,
  value,
  suggestions = [],
  onChange,
  disabled = false,
  placeholder = "Search or create a tag",
  suggestionError,
  formatNewValue,
}: TagPickerProps) {
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const selectedTags = useMemo(() => {
    const seen = new Set<string>();
    return value.filter((item) => {
      const key = normalizeTag(item);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [value]);
  const suggestionMap = useMemo(() => {
    const entries = new Map<string, string>();
    for (const tag of suggestions) {
      const key = normalizeTag(tag);
      if (key && !entries.has(key)) entries.set(key, tag.trim());
    }
    return entries;
  }, [suggestions]);
  const normalizedQuery = normalizeTag(query);
  const selectedKeys = new Set(selectedTags.map(normalizeTag));
  const matches = [...suggestionMap.entries()]
    .filter(([key]) => !selectedKeys.has(key))
    .filter(
      ([key, tag]) =>
        !normalizedQuery ||
        key.includes(normalizedQuery) ||
        normalizeTag(tag).includes(normalizedQuery),
    )
    .slice(0, 8);
  const exactMatch = suggestionMap.has(normalizedQuery) || selectedKeys.has(normalizedQuery);
  const canCreate = Boolean(normalizedQuery) && !exactMatch;
  const optionCount = matches.length + Number(canCreate);

  const addTag = (candidate: string) => {
    const key = normalizeTag(candidate);
    if (!key || selectedKeys.has(key)) {
      setQuery("");
      setActiveIndex(-1);
      return;
    }
    const existing = suggestionMap.get(key);
    onChange([
      ...selectedTags,
      existing ?? formatNewValue?.(candidate.trim()) ?? key,
    ]);
    setQuery("");
    setActiveIndex(-1);
    setOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && optionCount > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => (current + 1 + optionCount) % optionCount);
      return;
    }
    if (event.key === "ArrowUp" && optionCount > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        current <= 0 ? optionCount - 1 : current - 1,
      );
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "Backspace" && !query && selectedTags.length) {
      onChange(selectedTags.slice(0, -1));
      return;
    }
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (open && activeIndex >= 0 && activeIndex < matches.length) {
        addTag(matches[activeIndex][1]);
      } else if (open && activeIndex === matches.length && canCreate) {
        addTag(query);
      } else if (exactMatch) {
        addTag(suggestionMap.get(normalizedQuery) ?? query);
      } else if (canCreate) {
        addTag(query);
      }
    }
  };

  return (
    <div className="grid gap-1.5 text-xs text-slate-400">
      <span className="font-medium">{label}</span>
      <div className="rounded-xl border border-white/10 bg-[#040c16] p-2 focus-within:border-cyan-300/50">
        <div className="flex flex-wrap gap-1.5">
          {selectedTags.map((tag) => (
            <span
              key={normalizeTag(tag)}
              className="inline-flex items-center gap-1 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-2.5 py-1 text-[11px] text-cyan-100"
            >
              <Tag size={11} aria-hidden="true" />
              {tag}
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChange(
                    selectedTags.filter(
                      (item) => normalizeTag(item) !== normalizeTag(tag),
                    ),
                  )
                }
                aria-label={`Remove ${tag} tag`}
                className="rounded-full text-cyan-100/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-40"
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={query}
            disabled={disabled}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(-1);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            onBlur={(event) => {
              if (!event.currentTarget.parentElement?.parentElement?.contains(
                event.relatedTarget as Node | null,
              )) {
                setOpen(false);
              }
            }}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open && optionCount > 0}
            aria-controls={listboxId}
            aria-activedescendant={
              open && activeIndex >= 0
                ? `${listboxId}-option-${activeIndex}`
                : undefined
            }
            aria-label={label}
            placeholder={selectedTags.length ? "Add another…" : placeholder}
            className="min-w-[10rem] flex-1 bg-transparent px-2 py-1.5 text-xs text-slate-100 outline-none placeholder:text-slate-600 disabled:opacity-50"
          />
        </div>
        {open && optionCount > 0 && (
          <div
            id={listboxId}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="mt-2 max-h-48 overflow-y-auto border-t border-white/[0.06] pt-1"
          >
            {matches.map(([key, tag], index) => (
              <div
                id={`${listboxId}-option-${index}`}
                key={key}
                role="option"
                aria-selected={activeIndex === index}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => addTag(tag)}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs ${
                  activeIndex === index
                    ? "bg-cyan-300/10 text-cyan-100"
                    : "text-slate-300 hover:bg-white/[0.04]"
                }`}
              >
                <span>{tag}</span>
                <Plus size={13} aria-hidden="true" />
              </div>
            ))}
            {canCreate && (
              <div
                id={`${listboxId}-option-${matches.length}`}
                role="option"
                aria-selected={activeIndex === matches.length}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => addTag(query)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs ${
                  activeIndex === matches.length
                    ? "bg-cyan-300/10 text-cyan-100"
                    : "text-slate-300 hover:bg-white/[0.04]"
                }`}
              >
                <Plus size={13} aria-hidden="true" />
                Create “{normalizeTag(query)}”
              </div>
            )}
          </div>
        )}
        {open && !optionCount && normalizedQuery && (
          <p className="px-2.5 py-2 text-[11px] text-slate-500" role="status">
            That tag is already selected.
          </p>
        )}
      </div>
      <span className="text-[10px] text-slate-500">
        Select an existing value or type a new one. Press Enter or comma to add.
      </span>
      {suggestionError && (
        <span className="text-[10px] text-amber-300" role="status">
          Saved tag suggestions are unavailable: {suggestionError}
        </span>
      )}
    </div>
  );
}
