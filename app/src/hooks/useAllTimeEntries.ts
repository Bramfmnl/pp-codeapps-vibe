import { useState, useEffect, useCallback } from 'react';
import { Vibe_timeentriesService } from '../generated/services/Vibe_timeentriesService';
import type { TimeEntry } from '../types';

export function useAllTimeEntries() {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await Vibe_timeentriesService.getAll({
        orderBy: ['vibe_date desc'],
      });
      setEntries(result.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return { entries, loading, error, refetch: load };
}
