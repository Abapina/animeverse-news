import { useCallback, useEffect, useState } from 'react';

// Loads a JSON endpoint, reloads it every `everyMs` and whenever the tab becomes visible again.
export function useJson(url, everyMs, onData) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(url);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Server answered ${res.status}`);
      onData?.(json);
      setData(json);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [url, onData]); // pass a stable onData (e.g. from useCallback)

  useEffect(() => {
    load();
    const timer = setInterval(load, everyMs);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load, everyMs]);

  return { data, error, loading, reload: load };
}

// Re-render every `ms` so countdowns and "5m ago" labels stay current.
export function useTick(ms = 60 * 1000) {
  const [, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}
