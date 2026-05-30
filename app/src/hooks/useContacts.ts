import { useState, useEffect, useCallback } from 'react';
import { ContactsService } from '../generated/services/ContactsService';
import type { LookupOption } from '../types';

export function useContacts() {
  const [contacts, setContacts] = useState<LookupOption[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    ContactsService.getAll({
      filter: 'statecode eq 0',
      orderBy: ['fullname asc'],
      top: 250,
    })
      .then((result) =>
        setContacts(
          (result.data ?? []).map((c) => ({
            id: c.contactid,
            name: c.fullname ?? '',
            approverId: c._vibe_approver_value,
          }))
        )
      )
      .catch(() => setContacts([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  return { contacts, loading, refetch: load };
}
