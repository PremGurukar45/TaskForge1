import { useEffect, useState } from 'react';
import { demo } from '../demo';
import { loadSnapshot } from '../services/api';

export function useSnapshot(isDemo) {
  const [live, setLive] = useState(null);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (isDemo) return;
    const controller = new AbortController();
    let timer;
    const load = () => loadSnapshot(controller.signal)
      .then(d => { setLive(d); setError(null); })
      .catch(e => { if (!controller.signal.aborted) { setLive(null); setError(e.message); } })
      .finally(() => { if (!controller.signal.aborted) timer = setTimeout(load, 4000); });
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [isDemo, tick]);
  return { data: isDemo ? demo : live, loading: !isDemo && !live && !error,
    error: isDemo ? null : error, reload: () => setTick(v => v + 1) };
}
