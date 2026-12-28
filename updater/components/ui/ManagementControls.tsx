"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface ManagementToolbarProps {
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  status: string;
  onStatusChange?: (value: string) => void;
  statusOptions?: SelectOption[];
  sort: string;
  onSortChange: (value: string) => void;
  group?: string;
  onGroupChange?: (value: string) => void;
  groupLabel?: string;
  groupOptions?: SelectOption[];
  resultCount: number;
  totalCount: number;
}

export function ManagementToolbar({
  search,
  onSearch,
  searchPlaceholder,
  status,
  onStatusChange,
  statusOptions,
  sort,
  onSortChange,
  group,
  onGroupChange,
  groupLabel,
  groupOptions,
  resultCount,
  totalCount,
}: ManagementToolbarProps) {
  return (
    <div className="list-toolbar">
      <label className="list-toolbar-search relative block">
        <span className="sr-only">{searchPlaceholder}</span>
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
        />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={searchPlaceholder}
          className="control-input min-h-10 w-full pl-9 text-xs"
          type="search"
        />
      </label>
      {groupOptions && onGroupChange && (
        <label>
          <span className="sr-only">{groupLabel || "Filter by category"}</span>
          <select
            value={group || "all"}
            onChange={(event) => onGroupChange(event.target.value)}
            className="control-select min-h-10 text-xs"
          >
            <option value="all">{groupLabel || "All categories"}</option>
            {groupOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {(statusOptions?.length || 0) > 1 && onStatusChange && (
        <label>
          <span className="sr-only">Filter by status</span>
          <select
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
            className="control-select min-h-10 text-xs"
          >
            {statusOptions?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        <span className="sr-only">Sort results</span>
        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value)}
          className="control-select min-h-10 text-xs"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
        </select>
      </label>
      <p className="ml-auto px-1 text-[10px] text-slate-500" aria-live="polite">
        {resultCount} of {totalCount}
      </p>
    </div>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;
  const firstItem = (page - 1) * 6 + 1;
  const lastItem = Math.min(page * 6, totalItems);

  return (
    <nav
      aria-label="Pagination"
      className="mt-5 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-xs text-slate-500">
        Showing <span className="text-slate-300">{firstItem}–{lastItem}</span> of{" "}
        <span className="text-slate-300">{totalItems}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="pagination-button"
          aria-label="Previous page"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={15} />
        </button>
        {Array.from({ length: totalPages }, (_, index) => index + 1).map(
          (pageNumber) => (
            <button
              type="button"
              key={pageNumber}
              className="pagination-button"
              aria-current={pageNumber === page ? "page" : undefined}
              aria-label={`Page ${pageNumber}`}
              onClick={() => onPageChange(pageNumber)}
            >
              {pageNumber}
            </button>
          ),
        )}
        <button
          type="button"
          className="pagination-button"
          aria-label="Next page"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
}
