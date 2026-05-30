import { useState, useEffect, useCallback } from 'react';
import { Vibe_timesheetsService } from '../generated/services/Vibe_timesheetsService';
import { Vibe_timeentriesService } from '../generated/services/Vibe_timeentriesService';
import type { Timesheet } from '../types';
import type { Vibe_timesheetsBase } from '../generated/models/Vibe_timesheetsModel';
import { getWeekStart, getWeekEnd, toISODateString } from '../utils/dateUtils';

const formatHoursForMessage = (hours: number): string => Number(hours.toFixed(2)).toString();

export function useTimesheets() {
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await Vibe_timesheetsService.getAll({
        orderBy: ['vibe_start_date desc'],
      });
      setTimesheets(result.data ?? []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const getOrCreateForWeek = useCallback(async (date: Date): Promise<string> => {
    const weekStart = getWeekStart(date);
    const weekEnd = getWeekEnd(weekStart);
    const startStr = toISODateString(weekStart);
    const endStr = toISODateString(weekEnd);

    // Fetch fresh to avoid stale state
    const fresh = await Vibe_timesheetsService.getAll({});

    const existing = (fresh.data ?? []).find(
      (ts) =>
        ts.vibe_start_date?.startsWith(startStr) &&
        ts.vibe_end_date?.startsWith(endStr)
    );

    if (existing) return existing.vibe_timesheetid;

    // Create a new timesheet for this week
    const createResult = await Vibe_timesheetsService.create({
      vibe_name: `Week ${startStr} – ${endStr}`,
      vibe_start_date: startStr,
      vibe_end_date: endStr,
      vibe_status: 100000000, // Draft
      statecode: 0,
    } as unknown as Omit<Vibe_timesheetsBase, 'vibe_timesheetid'>);

    await load();

    if (!createResult.data?.vibe_timesheetid) {
      throw new Error('Failed to create timesheet — no ID returned');
    }

    return createResult.data.vibe_timesheetid;
  }, [load]);

  const submitTimesheet = useCallback(async (id: string, totalHours: number): Promise<void> => {
    const formattedHours = formatHoursForMessage(totalHours);

    if (totalHours < 20) {
      throw new Error(`Cannot submit: fewer than 20 hours logged (current: ${formattedHours}h)`);
    }

    if (totalHours > 60) {
      throw new Error(`Cannot submit: more than 60 hours logged (current: ${formattedHours}h)`);
    }

    // Update timesheet status to Submitted
    await Vibe_timesheetsService.update(id, {
      vibe_status: 100000001,
    } as unknown as Partial<Omit<Vibe_timesheetsBase, 'vibe_timesheetid'>>);

    // Set all linked time entries to PendingApproval
    try {
      const entriesResult = await Vibe_timeentriesService.getAll({
        filter: `_vibe_timesheet_value eq ${id}`,
      });
      const linked = entriesResult.data ?? [];
      await Promise.all(
        linked.map((e) =>
          Vibe_timeentriesService.update(
            e.vibe_timeentryid,
            { statuscode: 342940001 } as any
          )
        )
      );
    } catch {
      // Non-critical: timesheet is already submitted even if entries statuscode update fails
    }

    await load();
  }, [load]);

  const updateNotes = useCallback(async (id: string, notes: string): Promise<void> => {
    await Vibe_timesheetsService.update(id, {
      vibe_notes: notes,
    } as unknown as Partial<Omit<Vibe_timesheetsBase, 'vibe_timesheetid'>>);

    await load();
  }, [load]);

  return {
    timesheets,
    loading,
    error,
    refetch: load,
    getOrCreateForWeek,
    submitTimesheet,
    updateNotes,
  };
}
