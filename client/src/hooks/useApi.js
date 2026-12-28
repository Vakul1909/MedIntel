import { useCallback, useEffect, useState } from 'react';
import { modelApi } from '../services/api';

/** Generic loader: { data, error, loading, reload } */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const load = useCallback(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    run()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => {
      alive = false;
    };
  }, [run]);
  useEffect(() => load(), [load]);
  return { ...state, reload: load };
}

// Evaluation reports and model info rarely change: cache them for the session.
const cache = {};
function cached(key, loader) {
  if (!cache[key]) cache[key] = loader().catch((e) => { delete cache[key]; throw e; });
  return cache[key];
}

export const useReports = () =>
  useAsync(() => cached('reports', async () => {
    const [diabetes, cancer] = await Promise.all([modelApi.metrics('diabetes'), modelApi.metrics('cancer')]);
    return { diabetes, cancer };
  }), []);

export const useModelInfo = () => useAsync(() => cached('info', () => modelApi.info()), []);

/** Test metrics of the model actually deployed for a disease */
export function selectedMetrics(report) {
  if (!report) return null;
  return report.models.find((m) => m.name === report.selected_model) || null;
}
