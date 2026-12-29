export function fuzzyScore(query, candidate) {
  const needle = query.trim().toLowerCase();
  const haystack = candidate.toLowerCase();
  if (!needle || !haystack) return 0;

  const position = haystack.indexOf(needle);
  if (position >= 0) return 100 - Math.min(position, 40);

  if (haystack.split(/[^a-z0-9]+/).some((word) => word.startsWith(needle))) {
    return 75;
  }

  let matched = 0;
  let gaps = 0;
  let lastIndex = -1;
  for (let index = 0; index < haystack.length; index += 1) {
    if (haystack[index] !== needle[matched]) continue;
    if (lastIndex >= 0) gaps += index - lastIndex - 1;
    lastIndex = index;
    matched += 1;
    if (matched === needle.length) {
      return Math.max(1, 45 - gaps - Math.floor(index / 20));
    }
  }
  return 0;
}

export function boundaryDirection({
  scrollTop,
  clientHeight,
  scrollHeight,
  deltaY,
}) {
  if (scrollHeight <= clientHeight + 8) return null;
  const bottomDistance = scrollHeight - clientHeight - scrollTop;
  if (deltaY > 0 && bottomDistance <= 8) return "next";
  if (deltaY < 0 && scrollTop <= 8) return "previous";
  return null;
}

export function adjacentItem(items, currentId, direction) {
  const currentIndex = items.findIndex((item) => item.id === currentId);
  if (currentIndex < 0) return null;
  const nextIndex = currentIndex + (direction === "next" ? 1 : -1);
  return items[nextIndex] ?? null;
}
