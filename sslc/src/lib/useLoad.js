import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Loads data from the backend: const { data, error, loading, reload } = useLoad('/subjects')
export function useLoad(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    let active = true;
    setState((s) => ({ ...s, loading: true }));
    api.get(path)
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState((s) => ({ data: s.data, error, loading: false })));
    return () => { active = false; };
  }, [path, round]);

  const reload = useCallback(() => setRound((r) => r + 1), []);
  return { ...state, reload };
}
