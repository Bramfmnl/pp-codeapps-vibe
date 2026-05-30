import type { TimeEntry } from '../types';

export function useCurrentUser(entries: TimeEntry[]) {
  const userId = entries.find((e) => e._owninguser_value)?._owninguser_value ?? null;
  const userName = entries.find((e) => e.owneridname)?.owneridname ?? null;

  return { userId, userName };
}
