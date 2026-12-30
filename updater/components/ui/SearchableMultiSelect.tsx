"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";

export interface MultiSelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SearchableMultiSelectProps {
  label: string;
  value: string[];
  options: MultiSelectOption[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

export function SearchableMultiSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: SearchableMultiSelectProps) {
  const [query, setQuery] = useState("");
  const visibleOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    return options
      .filter(
        (option) =>
          !term ||
          `${option.label} ${option.value} ${option.description ?? ""}`
            .toLowerCase()
            .includes(term),
      )
      .slice(0, 40);
  }, [options, query]);
  const labels = new Map(options.map((option) => [option.value, option.label]));
  const unmatched = value.filter((item) => !labels.has(item));

  const toggle = (selectedValue: string, checked: boolean) => {
    onChange(
      checked
        ? [...value.filter((item) => item !== selectedValue), selectedValue]
        : value.filter((item) => item !== selectedValue),
    );
  };

  return (
    <fieldset className="grid gap-1.5 text-xs text-slate-400" disabled={disabled}>
      <legend className="font-medium">{label}</legend>
      <div className="rounded-xl border border-white/10 bg-[#040c16] p-2">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {value.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-2.5 py-1 text-[10px] text-cyan-100"
            >
              {labels.get(item) ?? item}
              <button
                type="button"
                onClick={() => toggle(item, false)}
                aria-label={`Remove ${labels.get(item) ?? item}`}
                className="rounded-full text-cyan-100/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {unmatched.length > 0 && (
            <span className="sr-only">
              Existing selections no longer in this discipline: {unmatched.join(", ")}
            </span>
          )}
          {value.length === 0 && (
            <span className="px-1 py-1 text-[10px] text-slate-500">
              No related subsections selected.
            </span>
          )}
        </div>
        <label className="relative block">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search existing subsections"
            aria-label={`Search ${label.toLowerCase()}`}
            className="w-full rounded-lg border border-white/[0.08] bg-black/20 py-2 pl-8 pr-2 text-[11px] text-slate-100 outline-none focus:border-cyan-300/40"
          />
        </label>
        <div className="mt-2 max-h-44 space-y-0.5 overflow-y-auto" role="group" aria-label={label}>
          {visibleOptions.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-[11px] hover:bg-white/[0.04]"
            >
              <input
                type="checkbox"
                checked={value.includes(option.value)}
                onChange={(event) => toggle(option.value, event.target.checked)}
                className="mt-0.5 accent-cyan-400"
              />
              <span className="min-w-0">
                <span className="block truncate text-slate-200">{option.label}</span>
                <span className="block truncate text-[9px] text-slate-500">
                  {option.description ?? option.value}
                </span>
              </span>
            </label>
          ))}
          {visibleOptions.length === 0 && (
            <p className="px-2 py-3 text-center text-[10px] text-slate-500" role="status">
              No matching subsections.
            </p>
          )}
          {visibleOptions.length === 40 && (
            <p className="px-2 py-2 text-center text-[9px] text-slate-600">
              Refine the search to see more results.
            </p>
          )}
        </div>
      </div>
    </fieldset>
  );
}
