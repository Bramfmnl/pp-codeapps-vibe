export function formatHours(hours: number | undefined | null): string {
  if (!hours) return '0h';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function sumHours(items: (number | undefined | null)[]): number {
  return items.reduce<number>((acc, h) => acc + (h ?? 0), 0);
}
