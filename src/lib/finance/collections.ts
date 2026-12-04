/** Index items by id for constant-time lookups (e.g. resolving names in tables). */
export const byId = <T extends { id: string }>(items: readonly T[]): Map<string, T> =>
  new Map(items.map((item) => [item.id, item]));
