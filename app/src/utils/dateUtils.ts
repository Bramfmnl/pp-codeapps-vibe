export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday = 1
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekEnd(weekStart: Date): Date {
  const d = new Date(weekStart);
  d.setDate(d.getDate() + 6);
  return d;
}

export function toISODateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateHeading(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getWeekLabel(weekStart: Date): string {
  const end = getWeekEnd(weekStart);
  const fmtShort: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  const startStr = weekStart.toLocaleDateString('en-GB', fmtShort);
  const endStr = end.toLocaleDateString('en-GB', { ...fmtShort, year: 'numeric' });
  return `${startStr} – ${endStr}`;
}

export function isInWeek(dateStr: string | undefined, weekStart: Date): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr.split('T')[0] + 'T00:00:00');
  const end = getWeekEnd(weekStart);
  return d >= weekStart && d <= end;
}

export function groupByDate<T extends { vibe_date?: string }>(entries: T[]): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const e of entries) {
    const key = e.vibe_date ? e.vibe_date.split('T')[0] : '';
    if (!key) continue;
    const arr = map.get(key) ?? [];
    arr.push(e);
    map.set(key, arr);
  }
  return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
}

export function getWeekDays(weekStart: Date): { iso: string; label: string }[] {
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return dayLabels.map((label, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return { iso: toISODateString(d), label };
  });
}
