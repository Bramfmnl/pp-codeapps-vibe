import { useState, useEffect } from 'react';
import { SystemusersService } from '../generated/services/SystemusersService';

export interface SystemUserOption {
  id: string;
  name: string;
}

export function useSystemUsers() {
  const [users, setUsers] = useState<SystemUserOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    SystemusersService.getAll({
      filter: 'isdisabled eq false',
      orderBy: ['fullname asc'],
      top: 250,
    })
      .then((result) =>
        setUsers(
          (result.data ?? [])
            .filter(u => u.fullname)
            .map((u) => ({ id: u.systemuserid, name: u.fullname ?? '' }))
        )
      )
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, []);

  return { users, loading };
}
