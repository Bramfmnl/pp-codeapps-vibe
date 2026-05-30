import { useState, useEffect, useCallback } from 'react';
import { Vibe_timeentriesService } from '../generated/services/Vibe_timeentriesService';
import type { TimeEntry } from '../types';
import type { Vibe_timeentriesBase } from '../generated/models/Vibe_timeentriesModel';

export function useTimeEntries() {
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
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createEntry = useCallback(async (
    record: Omit<Vibe_timeentriesBase, 'vibe_timeentryid'>
  ) => {
    const result = await Vibe_timeentriesService.create({
      ...record,
      statuscode: 342940001, // PendingApproval
    } as unknown as Omit<Vibe_timeentriesBase, 'vibe_timeentryid'>);
    await load();
    return result;
  }, [load]);

  const updateEntry = useCallback(async (
    id: string,
    fields: Partial<Omit<Vibe_timeentriesBase, 'vibe_timeentryid'>>
  ) => {
    const result = await Vibe_timeentriesService.update(id, fields);
    await load();
    return result;
  }, [load]);

  const deleteEntry = useCallback(async (id: string) => {
    await Vibe_timeentriesService.delete(id);
    await load();
  }, [load]);

  return { entries, loading, error, refetch: load, createEntry, updateEntry, deleteEntry };
}
