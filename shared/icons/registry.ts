import iconRegistryData from "./icon-registry.json";

export const iconRegistry = iconRegistryData;

export type IconKey = keyof typeof iconRegistry.icons;
export type IconDefinition = (typeof iconRegistry.icons)[IconKey];
export type IconCategoryKey = keyof typeof iconRegistry.categories;
export type IconCategory = {
  id: IconCategoryKey;
  label: string;
  keys: IconKey[];
};

export interface IconComponentResolution<T> {
  key: IconKey;
  definition: IconDefinition;
  Component: T;
  isFallback: boolean;
}

const iconKeys = Object.keys(iconRegistry.icons) as IconKey[];
const iconCategories = Object.entries(iconRegistry.categories).map(
  ([id, category]) => ({
    id: id as IconCategoryKey,
    label: category.label,
    keys: category.keys.filter(isIconKey),
  }),
);

export const FALLBACK_ICON_KEY: IconKey = isIconKey(iconRegistry.fallbackKey)
  ? iconRegistry.fallbackKey
  : "layers";

function normalizeSearchText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function categoriesForKey(key: IconKey) {
  return iconCategories.filter((category) => category.keys.includes(key));
}

function searchTextForKey(key: IconKey) {
  const definition = iconRegistry.icons[key];
  return normalizeSearchText(
    [
      key,
      definition.label,
      ...definition.aliases,
      ...categoriesForKey(key).map((category) => category.label),
    ].join(" "),
  );
}

export function getIconCategories(): IconCategory[] {
  return iconCategories;
}

export function getIconCategoriesForKey(key: IconKey): IconCategory[] {
  return categoriesForKey(key);
}

export function getIconDefinition(key: IconKey): IconDefinition {
  return iconRegistry.icons[key];
}

export function isIconKey(value: unknown): value is IconKey {
  return typeof value === "string" && Object.hasOwn(iconRegistry.icons, value);
}

export function searchIconRegistry(
  query: string,
): Array<{ key: IconKey; definition: IconDefinition }> {
  const normalizedQuery = normalizeSearchText(query);
  const queryWords = normalizedQuery.split(" ").filter(Boolean);
  const meaningfulQueryWords = queryWords.filter((word) => word.length > 1);

  return iconKeys
    .map((key) => ({ key, definition: iconRegistry.icons[key] }))
    .map((entry) => {
      if (!queryWords.length) return { ...entry, score: 0 };
      const searchText = searchTextForKey(entry.key);
      const matchedWords = meaningfulQueryWords.filter((word) =>
        searchText.includes(word),
      );
      const exactPhraseMatch = searchText.includes(normalizedQuery);
      const exactSingleCharacterMatch =
        !meaningfulQueryWords.length &&
        queryWords.length === 1 &&
        searchText.split(" ").includes(queryWords[0]);
      return {
        ...entry,
        score:
          matchedWords.length * 2 +
          (exactPhraseMatch ? 10 : 0) +
          (exactSingleCharacterMatch ? 10 : 0),
      };
    })
    .filter((entry) => !queryWords.length || entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .map(({ key, definition }) => ({ key, definition }));
}

export function recommendIconRegistry(
  name: string,
  description: string,
  limit = 8,
): Array<{ key: IconKey; definition: IconDefinition }> {
  const query = normalizeSearchText(`${name} ${description}`);
  const allQueryWords = query.split(" ").filter(Boolean);
  const queryWords = Array.from(
    new Set(allQueryWords.filter((word) => word.length > 1)),
  );
  const fallback = {
    key: FALLBACK_ICON_KEY,
    definition: iconRegistry.icons[FALLBACK_ICON_KEY],
  };
  if (!queryWords.length) return [fallback];

  const ranked = iconKeys
    .map((key) => {
      const definition = iconRegistry.icons[key];
      const terms = [
        key,
        definition.label,
        ...definition.aliases,
        ...categoriesForKey(key).map((category) => category.label),
      ].map(normalizeSearchText);
      let score = 0;
      for (const term of terms) {
        if (
          term &&
          ((term.length > 1 && query.includes(term)) ||
            allQueryWords.includes(term))
        ) {
          score += 8 + Math.min(term.length, 20) / 10;
        }
        for (const word of term.split(" ")) {
          if (queryWords.includes(word)) score += word.length > 3 ? 3 : 1;
          else if (
            word.length > 3 &&
            queryWords.some((queryWord) => word.includes(queryWord))
          ) {
            score += 1;
          }
        }
      }
      return { key, definition, score };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.definition.label.localeCompare(right.definition.label),
    );

  if (!ranked.length) return [fallback];
  return ranked.slice(0, Math.max(1, limit)).map(({ key, definition }) => ({
    key,
    definition,
  }));
}

export function resolveIconKey(value: unknown): IconKey {
  if (isIconKey(value)) return value;
  const searchValue = typeof value === "string" ? value : "";
  if (!normalizeSearchText(searchValue)) return FALLBACK_ICON_KEY;
  return searchIconRegistry(searchValue)[0]?.key ?? FALLBACK_ICON_KEY;
}

export function getDefaultDisciplineIconKey(slug: string): IconKey {
  const key =
    iconRegistry.disciplines[slug as keyof typeof iconRegistry.disciplines];
  return isIconKey(key) ? key : FALLBACK_ICON_KEY;
}

export function resolveDisciplineIconKey(icon: unknown, slug?: string): IconKey {
  const key = typeof icon === "string" ? icon.trim() : "";
  if (slug && iconRegistry.legacyDisciplineDefaults[
    slug as keyof typeof iconRegistry.legacyDisciplineDefaults
  ] === key) {
    return getDefaultDisciplineIconKey(slug);
  }
  if (isIconKey(key)) return key;
  return slug ? getDefaultDisciplineIconKey(slug) : FALLBACK_ICON_KEY;
}

export function resolveIcon<T>(
  value: unknown,
  getComponent: (key: IconKey, definition: IconDefinition) => T | undefined,
  fallbackComponent: T,
): IconComponentResolution<T> {
  const key = resolveIconKey(value);
  const definition = iconRegistry.icons[key];
  const Component = getComponent(key, definition);
  const fallbackDefinition = iconRegistry.icons[FALLBACK_ICON_KEY];
  const fallback = getComponent(FALLBACK_ICON_KEY, fallbackDefinition);

  return {
    key,
    definition,
    Component: Component ?? fallback ?? fallbackComponent,
    isFallback: (!isIconKey(value) && key === FALLBACK_ICON_KEY) || !Component,
  };
}

export function resolveDisciplineIcon<T>(
  icon: unknown,
  slug: string | undefined,
  getComponent: (key: IconKey, definition: IconDefinition) => T | undefined,
  fallbackComponent: T,
): IconComponentResolution<T> {
  const key = resolveDisciplineIconKey(icon, slug);
  const resolved = resolveIcon(key, getComponent, fallbackComponent);
  return {
    ...resolved,
    isFallback:
      resolved.isFallback ||
      ((typeof icon !== "string" || !icon.trim() || !isIconKey(icon)) &&
        key === FALLBACK_ICON_KEY),
  };
}
