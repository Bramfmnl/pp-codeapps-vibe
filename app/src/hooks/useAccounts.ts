import { useState, useEffect, useCallback } from 'react';
import { AccountsService } from '../generated/services/AccountsService';
import type { LookupOption } from '../types';

export function useAccounts() {
  const [accounts, setAccounts] = useState<LookupOption[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    AccountsService.getAll({
      filter: 'statecode eq 0',
      orderBy: ['name asc'],
      top: 250,
    })
      .then((result) =>
        setAccounts(
          (result.data ?? []).map((a) => ({
            id: a.accountid,
            name: a.name ?? '',
            approverId: a._vibe_approverid_value,
          }))
        )
      )
      .catch(() => setAccounts([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  return { accounts, loading, refetch: load };
}
