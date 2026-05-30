import { useState, useEffect, useCallback, useMemo } from 'react';
import { Vibe_timeentriesService } from '../generated/services/Vibe_timeentriesService';
import type { TimeEntry, LookupOption } from '../types';

const PENDING_APPROVAL = 342940001 as const;
const APPROVED = 342940002 as const;

export function useApprovalQueue(
  currentUserId: string | null,
  accounts: LookupOption[],
  contacts: LookupOption[]
) {
  const [allEntries, setAllEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!currentUserId) {
      setAllEntries([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await Vibe_timeentriesService.getAll({ orderBy: ['vibe_date desc'] });
      setAllEntries(result.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    void load();
  }, [load]);

  const approverAccountIds = useMemo(
    () => new Set(accounts.filter((a) => a.approverId === currentUserId).map((a) => a.id)),
    [accounts, currentUserId]
  );
  const approverContactIds = useMemo(
    () => new Set(contacts.filter((c) => c.approverId === currentUserId).map((c) => c.id)),
    [contacts, currentUserId]
  );

  const myApprovalEntries = useMemo(
    () =>
      allEntries.filter(
        (e) =>
          (e._vibe_account_value && approverAccountIds.has(e._vibe_account_value)) ||
          (e._vibe_contact_value && approverContactIds.has(e._vibe_contact_value)) ||
          (currentUserId && e._owninguser_value === currentUserId)
      ),
    [allEntries, approverAccountIds, approverContactIds, currentUserId]
  );

  const pendingEntries = useMemo(
    () => myApprovalEntries.filter((e) => e.statuscode === PENDING_APPROVAL),
    [myApprovalEntries]
  );

  const approveEntry = useCallback(
    async (entryId: string) => {
      await Vibe_timeentriesService.update(entryId, { statuscode: APPROVED } as any);
      await load();
    },
    [load]
  );

  return {
    pendingEntries,
    allApprovalEntries: myApprovalEntries,
    loading,
    error,
    approveEntry,
    refetch: load,
  };
}
