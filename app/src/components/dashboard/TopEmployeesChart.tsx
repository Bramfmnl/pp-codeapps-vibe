import { useMemo } from 'react';
import { makeStyles, tokens, Text, Spinner } from '@fluentui/react-components';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAllTimeEntries } from '../../hooks/useAllTimeEntries';
import { useSystemUsers } from '../../hooks/useSystemUsers';
import { DashboardCard } from './DashboardCard';
import { formatHours } from '../../utils/timeUtils';

const TOP_EMPLOYEES_GRADIENT_ID = 'top-employees-gradient';

type TooltipValue = number | string | ReadonlyArray<number | string> | undefined;
type TooltipName = number | string | undefined;

function formatTooltipValue(value: TooltipValue, name?: TooltipName): [string, string] {
  const hours = Array.isArray(value) ? Number(value[0]) : Number(value);
  return [formatHours(hours || 0), name !== undefined ? String(name) : 'Hours'];
}

const useStyles = makeStyles({
  chartContainer: {
    width: '100%',
    height: '320px',
  },
  chartCard: {
    minHeight: '400px',
  },
  centerContent: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '200px',
    color: tokens.colorNeutralForeground2,
  },
});

export function TopEmployeesChart() {
  const styles = useStyles();
  const { entries, loading: entriesLoading, error } = useAllTimeEntries();
  const { users, loading: usersLoading } = useSystemUsers();

  const loading = entriesLoading || usersLoading;

  const topEmployees = useMemo(() => {
    const userNameMap = new Map(users.map((u) => [u.id, u.name]));
    const totals = new Map<string, { name: string; hours: number }>();

    for (const entry of entries) {
      const userId = entry._owninguser_value ?? entry.ownerid ?? 'unknown';
      const name = userNameMap.get(userId) ?? ((entry.owneridname ?? '').trim() || userId);
      const hours = entry.vibe_hours ?? 0;
      const existing = totals.get(userId);
      if (existing) {
        existing.hours += hours;
      } else {
        totals.set(userId, { name, hours });
      }
    }

    return Array.from(totals.values())
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 10);
  }, [entries, users]);

  return (
    <DashboardCard title="Top 10 employees by hours logged" className={styles.chartCard}>
      {loading && (
        <div className={styles.centerContent}>
          <Spinner label="Loading employee data..." />
        </div>
      )}
      {!loading && error && (
        <div className={styles.centerContent}>
          <Text>{error}</Text>
        </div>
      )}
      {!loading && !error && topEmployees.length === 0 && (
        <div className={styles.centerContent}>
          <Text>No time entries found.</Text>
        </div>
      )}
      {!loading && !error && topEmployees.length > 0 && (
        <div className={styles.chartContainer}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topEmployees} layout="vertical" margin={{ left: 16, right: 32, top: 4, bottom: 4 }}>
              <defs>
                <linearGradient id={TOP_EMPLOYEES_GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0078d4" />
                  <stop offset="100%" stopColor="#22c55e" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickFormatter={(v: number) => `${v}h`} />
              <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 12 }} />
              <Tooltip formatter={formatTooltipValue} />
              <Bar dataKey="hours" radius={[0, 6, 6, 0]}>
                {topEmployees.map((entry) => (
                  <Cell key={entry.name} fill={`url(#${TOP_EMPLOYEES_GRADIENT_ID})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardCard>
  );
}
