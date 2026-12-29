export type BoundaryDirection = "next" | "previous";

export function fuzzyScore(query: string, candidate: string): number;
export function boundaryDirection(input: {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
  deltaY: number;
}): BoundaryDirection | null;
export function adjacentItem<T extends { id: string }>(
  items: T[],
  currentId: string,
  direction: BoundaryDirection,
): T | null;
