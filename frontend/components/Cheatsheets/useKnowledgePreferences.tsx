"use client";

import { useCallback, useEffect, useState } from "react";
import { createContext, useContext, type ReactNode } from "react";

export interface SavedKnowledgeItem {
  key: string;
  id: string;
  title: string;
  description: string;
  kind: string;
  disciplineSlug: string;
  disciplineTitle: string;
  sectionSlug: string;
  href: string;
  code?: string;
  savedAt?: string;
}

interface KnowledgePreferences {
  favorites: SavedKnowledgeItem[];
  bookmarks: SavedKnowledgeItem[];
  recentlyViewed: SavedKnowledgeItem[];
  recentlyCopied: SavedKnowledgeItem[];
  searchHistory: string[];
  readingProgress: Record<string, number>;
  autoAdvance: boolean;
  theme: "dark" | "light";
}

const storageKey = "cyber-knowledge-preferences-v1";
const emptyPreferences: KnowledgePreferences = {
  favorites: [],
  bookmarks: [],
  recentlyViewed: [],
  recentlyCopied: [],
  searchHistory: [],
  readingProgress: {},
  autoAdvance: true,
  theme: "dark",
};

function isSavedItem(value: unknown): value is SavedKnowledgeItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedKnowledgeItem>;
  return (
    typeof item.key === "string" &&
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.href === "string" &&
    typeof item.disciplineSlug === "string" &&
    typeof item.sectionSlug === "string"
  );
}

function parsePreferences(value: string): KnowledgePreferences {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object") return emptyPreferences;
  const record = parsed as Partial<KnowledgePreferences>;
  const savedItems = (items: unknown) =>
    Array.isArray(items) ? items.filter(isSavedItem).slice(0, 100) : [];
  return {
    favorites: savedItems(record.favorites),
    bookmarks: savedItems(record.bookmarks),
    recentlyViewed: savedItems(record.recentlyViewed).slice(0, 20),
    recentlyCopied: savedItems(record.recentlyCopied).slice(0, 20),
    searchHistory: Array.isArray(record.searchHistory)
      ? record.searchHistory.filter(
          (item): item is string => typeof item === "string" && item.length <= 100,
        ).slice(0, 12)
      : [],
    readingProgress:
      record.readingProgress &&
      typeof record.readingProgress === "object" &&
      !Array.isArray(record.readingProgress)
        ? Object.fromEntries(
            Object.entries(record.readingProgress)
              .filter(
                ([key, progress]) =>
                  typeof key === "string" &&
                  typeof progress === "number" &&
                  Number.isFinite(progress) &&
                  progress >= 0 &&
                  progress <= 1,
              )
              .slice(-500),
          )
        : {},
    autoAdvance:
      typeof record.autoAdvance === "boolean"
        ? record.autoAdvance
        : emptyPreferences.autoAdvance,
    theme: record.theme === "light" ? "light" : "dark",
  };
}

function prependUnique(items: SavedKnowledgeItem[], item: SavedKnowledgeItem, limit: number) {
  return [
    { ...item, savedAt: new Date().toISOString() },
    ...items.filter((current) => current.key !== item.key),
  ].slice(0, limit);
}

function useKnowledgePreferencesState() {
  const [preferences, setPreferences] = useState(emptyPreferences);
  const [hydrated, setHydrated] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setPreferences(parsePreferences(saved));
    } catch {
      setStorageUnavailable(true);
    } finally {
      setHydrated(true);
    }
  }, []);

  const commit = useCallback((next: KnowledgePreferences) => {
    setPreferences(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageUnavailable(false);
    } catch {
      setStorageUnavailable(true);
    }
  }, []);

  const toggleSavedItem = useCallback(
    (collection: "favorites" | "bookmarks", item: SavedKnowledgeItem) => {
      const current = preferences[collection];
      const exists = current.some((saved) => saved.key === item.key);
      commit({
        ...preferences,
        [collection]: exists
          ? current.filter((saved) => saved.key !== item.key)
          : prependUnique(current, item, 100),
      });
    },
    [commit, preferences],
  );

  const recordRecentlyViewed = useCallback(
    (item: SavedKnowledgeItem) => {
      commit({
        ...preferences,
        recentlyViewed: prependUnique(preferences.recentlyViewed, item, 20),
      });
    },
    [commit, preferences],
  );

  const recordRecentlyCopied = useCallback(
    (item: SavedKnowledgeItem) => {
      commit({
        ...preferences,
        recentlyCopied: prependUnique(preferences.recentlyCopied, item, 20),
      });
    },
    [commit, preferences],
  );

  const recordSearch = useCallback(
    (query: string) => {
      const normalized = query.trim().slice(0, 100);
      if (!normalized) return;
      commit({
        ...preferences,
        searchHistory: [
          normalized,
          ...preferences.searchHistory.filter(
            (item) => item.toLowerCase() !== normalized.toLowerCase(),
          ),
        ].slice(0, 12),
      });
    },
    [commit, preferences],
  );

  const setAutoAdvance = useCallback(
    (autoAdvance: boolean) => commit({ ...preferences, autoAdvance }),
    [commit, preferences],
  );

  const setTheme = useCallback(
    (theme: "dark" | "light") => commit({ ...preferences, theme }),
    [commit, preferences],
  );

  const clearHistory = useCallback(
    () =>
      commit({
        ...preferences,
        recentlyViewed: [],
        recentlyCopied: [],
        searchHistory: [],
      }),
    [commit, preferences],
  );

  const recordReadingProgress = useCallback(
    (sectionId: string, progress: number) => {
      if (!Number.isFinite(progress)) return;
      const bounded = Math.min(1, Math.max(0, progress));
      if (
        Math.abs((preferences.readingProgress[sectionId] ?? 0) - bounded) < 0.05
      ) {
        return;
      }
      const entries = Object.entries({
        ...preferences.readingProgress,
        [sectionId]: bounded,
      }).slice(-500);
      commit({
        ...preferences,
        readingProgress: Object.fromEntries(entries),
      });
    },
    [commit, preferences],
  );

  return {
    preferences,
    hydrated,
    storageUnavailable,
    toggleFavorite: (item: SavedKnowledgeItem) =>
      toggleSavedItem("favorites", item),
    toggleBookmark: (item: SavedKnowledgeItem) =>
      toggleSavedItem("bookmarks", item),
    isFavorite: (key: string) =>
      preferences.favorites.some((item) => item.key === key),
    isBookmarked: (key: string) =>
      preferences.bookmarks.some((item) => item.key === key),
    recordRecentlyViewed,
    recordRecentlyCopied,
    recordSearch,
    recordReadingProgress,
    setAutoAdvance,
    setTheme,
    clearHistory,
  };
}

type KnowledgePreferencesValue = ReturnType<typeof useKnowledgePreferencesState>;
const KnowledgePreferencesContext =
  createContext<KnowledgePreferencesValue | null>(null);

export function KnowledgePreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const value = useKnowledgePreferencesState();
  return (
    <KnowledgePreferencesContext.Provider value={value}>
      {children}
    </KnowledgePreferencesContext.Provider>
  );
}

export function useKnowledgePreferences() {
  const value = useContext(KnowledgePreferencesContext);
  if (!value) {
    throw new Error(
      "useKnowledgePreferences must be used within KnowledgePreferencesProvider.",
    );
  }
  return value;
}

export function knowledgeSectionItem(
  discipline: {
    slug: string;
    title: string;
  },
  section: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    kind: string;
  },
): SavedKnowledgeItem {
  return {
    key: `section:${section.id}`,
    id: section.id,
    title: section.title,
    description: section.summary,
    kind: section.kind,
    disciplineSlug: discipline.slug,
    disciplineTitle: discipline.title,
    sectionSlug: section.slug,
    href: `/cheatsheets/${encodeURIComponent(discipline.slug)}?section=${encodeURIComponent(section.id)}`,
  };
}

export function knowledgeCommandItem(
  section: SavedKnowledgeItem,
  code: string,
): SavedKnowledgeItem {
  let hash = 2166136261;
  for (let index = 0; index < code.length; index += 1) {
    hash ^= code.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return {
    ...section,
    key: `command:${section.id}:${(hash >>> 0).toString(36)}`,
    title: `${section.title} command`,
    description: section.description,
    code,
  };
}
