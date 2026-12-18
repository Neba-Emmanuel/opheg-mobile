// Late acknowledgments and overlapping pages must never replace a newer version.
export function upsertVersion<T extends { id: string; version: number }>(
  rows: T[],
  incoming: T,
  append = false,
): T[] {
  const current = rows.find((x) => x.id === incoming.id);
  if (current && current.version >= incoming.version) return rows;
  if (current) return rows.map((x) => (x.id === incoming.id ? incoming : x));
  return append ? [...rows, incoming] : [incoming, ...rows];
}
