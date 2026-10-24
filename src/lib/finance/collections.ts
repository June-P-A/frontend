import type { Card } from "./types";

/** Index items by id for constant-time lookups (e.g. resolving names in tables). */
export const byId = <T extends { id: string }>(items: readonly T[]): Map<string, T> =>
  new Map(items.map((item) => [item.id, item]));

/** Active cards grouped by the money source they belong to. */
export function activeCardsBySource(cards: readonly Card[]): Map<string, Card[]> {
  const groups = new Map<string, Card[]>();
  for (const card of cards) {
    if (!card.is_active) continue;
    const group = groups.get(card.source_id);
    if (group) group.push(card);
    else groups.set(card.source_id, [card]);
  }
  return groups;
}
