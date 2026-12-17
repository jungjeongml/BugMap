import { useCallback, useEffect, useRef, useState } from 'react';

export function errorStatus(error: unknown) {
  return (error as {statusCode?: number} | null)?.statusCode ?? 500;
}

type Page<T> = { items: T[]; nextCursor: string | null };

export function usePages<T extends { id: string }>(fetchPage: (cursor: string | undefined, signal: AbortSignal) => Promise<Page<T>>) {
  const pending = useRef<AbortController | undefined>(undefined);
  const [page, setPage] = useState<Page<T>>({ items: [], nextCursor: null });
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<number>();
  const load = useCallback(async (cursor?: string) => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setLoading(true);
    setFailure(undefined);
    if (!cursor) setPage({ items: [], nextCursor: null });
    try {
      const result = await fetchPage(cursor, request.signal);
      if (request.signal.aborted) return;
      setPage(previous => {
        if (!cursor) return result;
        const ids = new Set(previous.items.map(item => item.id));
        return { items: previous.items.concat(result.items.filter(item => !ids.has(item.id))), nextCursor: result.nextCursor };
      });
    } catch (error) {
      if (!request.signal.aborted) setFailure(errorStatus(error));
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  }, [fetchPage]);
  useEffect(() => {
    void load();
    return () => pending.current?.abort();
  }, [load]);
  return { ...page, failure, loading, more: () => void load(page.nextCursor ?? undefined) };
}
