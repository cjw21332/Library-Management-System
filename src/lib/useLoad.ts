import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './api';
import type { ApiResponse } from '../types/api';

// Fetch on mount / when deps change; ignores stale responses so fast typing never shows old results.
export function useLoad<T>(fn: () => Promise<ApiResponse<T>>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);
  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await load();
      if (id === seq.current) setData(res.data ?? null);
    } catch (e) {
      if (id === seq.current) setError(errorMessage(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
}
