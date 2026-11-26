export type Bbox = [west: number, south: number, east: number, north: number];
type Page<T> = { items: T[]; nextCursor: string | null };
type Viewport<T> = { kind: 'ready'; items: T[] } | { kind: 'limit' };

function checkAborted(signal: AbortSignal) {
  if (signal.aborted) throw Object.assign(new Error('Record query was cancelled'), { name: 'AbortError' });
}

export async function collectViewport<T extends { id: string }>(load: (cursor?: string) => Promise<Page<T>>, signal: AbortSignal): Promise<Viewport<T>> {
  const records = new Map<string, T>();
  const cursors = new Set<string>();
  let cursor: string | undefined;
  do {
    checkAborted(signal);
    const page = await load(cursor);
    checkAborted(signal);
    for (const item of page.items) records.set(item.id, item);
    if (records.size > 1000) return { kind: 'limit' };
    cursor = page.nextCursor ?? undefined;
    if (cursor) {
      if (cursors.has(cursor)) throw new Error('Record pagination repeated a cursor');
      cursors.add(cursor);
    }
  } while (cursor);
  return { kind: 'ready', items: [...records.values()] };
}

function longitude(value: number): number {
  if (value >= -180 && value <= 180) return value;
  return ((value + 180) % 360 + 360) % 360 - 180;
}

export function mapBounds(west: number, south: number, east: number, north: number): Bbox {
  const minimum = Math.max(south, -90);
  const maximum = Math.min(north, 90);
  if (east - west >= 360) return [-180, minimum, 180, maximum];
  return [longitude(west), minimum, longitude(east), maximum];
}
