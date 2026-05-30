import { useMemo } from 'react';
import { makeStyles, tokens, Text } from '@fluentui/react-components';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PieLabelRenderProps } from 'recharts';
import type { TimeEntry } from '../../types';
import { ENTRY_TYPE } from '../../types';
import { getWeekStart, toISODateString } from '../../utils/dateUtils';
import { formatHours, sumHours } from '../../utils/timeUtils';
import { DashboardCard } from './DashboardCard';
import { TopEmployeesChart } from './TopEmployeesChart';

const WORKWEEK_TARGET_HOURS = 40;
const DAILY_TARGET_HOURS = 8;
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TOP_CLIENTS_GRADIENT_ID = 'dashboard-top-clients-gradient';

const STATUS_PENDING = 342940001;
const STATUS_APPROVED = 342940002;

const STATUS_COLORS = {
  Active: '#0078d4',
  Pending: '#f59e0b',
  Approved: '#22c55e',
};

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  chartGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  kpiValue: {
    color: tokens.colorBrandForeground1,
    fontSize: tokens.fontSizeHero800,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightHero800,
  },
  kpiValuePending: {
    color: '#f59e0b',
    fontSize: tokens.fontSizeHero800,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightHero800,
  },
  kpiValueApproved: {
    color: '#22c55e',
    fontSize: tokens.fontSizeHero800,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightHero800,
  },
  kpiLabel: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
  },
  chartContainer: {
    width: '100%',
    height: '280px',
  },
  chartCard: {
    minHeight: '360px',
  },
  pieWrapper: {
    position: 'relative',
    width: '100%',
    height: '280px',
  },
  pieCenter: {
    position: 'absolute',
    inset: '0px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    flexDirection: 'column',
  },
  pieCenterValue: {
    color: tokens.colorBrandForeground1,
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightBold,
  },
  pieCenterLabel: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
  },
  legendRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalL,
    justifyContent: 'center',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '999px',
    flexShrink: 0,
  },
  emptyCard: {
    textAlign: 'center',
  },
  emptyTitle: {
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
  },
  emptyText: {
    color: tokens.colorNeutralForeground2,
  },
  sectionLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    paddingBottom: tokens.spacingVerticalXS,
  },
});

export interface DashboardProps {
  entries: TimeEntry[];
  clientsMap: Map<string, string>;
}

interface HoursByWeekDatum {
  label: string;
  active: number;
  pending: number;
  approved: number;
}

interface StatusDatum {
  name: string;
  value: number;
  color: string;
}

interface WorkTypeDatum {
  name: string;
  value: number;
  color: string;
}

interface TopClientDatum {
  name: string;
  hours: number;
}

interface DayOfWeekDatum {
  day: string;
  hours: number;
}

type TooltipValue = number | string | ReadonlyArray<number | string> | undefined;
type TooltipName = number | string | undefined;

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getEntryDate(entry: TimeEntry): Date | null {
  if (!entry.vibe_date) {
    return null;
  }

  const parsed = new Date(`${entry.vibe_date.split('T')[0]}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getShortDateLabel(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

function getTooltipHours(value: TooltipValue): number {
  if (Array.isArray(value)) {
    return Number(value[0]) || 0;
  }

  return Number(value) || 0;
}

function formatTooltipValue(value: TooltipValue, name?: TooltipName): [string, string] {
  return [formatHours(getTooltipHours(value)), name !== undefined ? String(name) : 'Hours'];
}

function renderPieLabel({
  cx,
  cy,
  innerRadius,
  outerRadius,
  midAngle,
  percent,
}: PieLabelRenderProps) {
  if (
    cx === undefined ||
    cy === undefined ||
    innerRadius === undefined ||
    outerRadius === undefined ||
    midAngle === undefined ||
    percent === undefined ||
    percent <= 0
  ) {
    return null;
  }

  const radius = Number(innerRadius) + (Number(outerRadius) - Number(innerRadius)) * 0.55;
  const angle = (-Number(midAngle) * Math.PI) / 180;
  const x = Number(cx) + radius * Math.cos(angle);
  const y = Number(cy) + radius * Math.sin(angle);

  return (
    <text
      x={x}
      y={y}
      fill="#ffffff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize="12"
      fontWeight="600"
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  );
}

export function Dashboard({ entries, clientsMap }: DashboardProps) {
  const styles = useStyles();

  const dashboardData = useMemo(() => {
    const currentWeekStart = getWeekStart(new Date());
    const currentWeekKey = toISODateString(currentWeekStart);
    const weeklyTotals = new Map<string, { active: number; pending: number; approved: number }>();
    const clientTotals = new Map<string, number>();
    const dayTotals: DayOfWeekDatum[] = DAY_LABELS.map((day) => ({ day, hours: 0 }));
    const uniqueClients = new Set<string>();
    let totalHours = 0;
    let thisWeekHours = 0;
    let accountHours = 0;
    let contactHours = 0;
    let pendingHours = 0;
    let approvedHours = 0;

    for (const entry of entries) {
      const hours = entry.vibe_hours ?? 0;
      const sc = entry.statuscode as number | undefined;
      totalHours += hours;

      if (sc === STATUS_PENDING) pendingHours += hours;
      if (sc === STATUS_APPROVED) approvedHours += hours;

      if (entry.vibe_entry_type === ENTRY_TYPE.ACCOUNT) accountHours += hours;
      if (entry.vibe_entry_type === ENTRY_TYPE.CONTACT) contactHours += hours;

      const accountName = (entry._vibe_account_value ? clientsMap.get(entry._vibe_account_value) : undefined)
        ?? entry.vibe_accountname?.trim();
      const contactName = (entry._vibe_contact_value ? clientsMap.get(entry._vibe_contact_value) : undefined)
        ?? entry.vibe_contactname?.trim();

      if (accountName) uniqueClients.add(accountName);
      if (contactName) uniqueClients.add(contactName);

      const clientName = accountName || contactName;
      if (clientName) clientTotals.set(clientName, (clientTotals.get(clientName) ?? 0) + hours);

      const entryDate = getEntryDate(entry);
      if (!entryDate) continue;

      const weekStart = getWeekStart(entryDate);
      const weekKey = toISODateString(weekStart);
      const week = weeklyTotals.get(weekKey) ?? { active: 0, pending: 0, approved: 0 };
      if (sc === STATUS_PENDING) week.pending += hours;
      else if (sc === STATUS_APPROVED) week.approved += hours;
      else week.active += hours;
      weeklyTotals.set(weekKey, week);

      if (weekKey === currentWeekKey) thisWeekHours += hours;

      const jsDay = entryDate.getDay();
      const dayIndex = jsDay === 0 ? 6 : jsDay - 1;
      dayTotals[dayIndex].hours += hours;
    }

    const hoursPerWeek: HoursByWeekDatum[] = Array.from({ length: 12 }, (_, index) => {
      const weekStart = addDays(currentWeekStart, -7 * (11 - index));
      const weekKey = toISODateString(weekStart);
      const w = weeklyTotals.get(weekKey) ?? { active: 0, pending: 0, approved: 0 };
      return { label: getShortDateLabel(weekStart), ...w };
    });

    const completedWeeks = Array.from({ length: 8 }, (_, index) => {
      const weekStart = addDays(currentWeekStart, -7 * (index + 1));
      const w = weeklyTotals.get(toISODateString(weekStart));
      return w ? w.active + w.pending + w.approved : 0;
    });

    const averageWeekHours = completedWeeks.length > 0 ? sumHours(completedWeeks) / completedWeeks.length : 0;

    const workTypeData: WorkTypeDatum[] = [
      { name: 'Account', value: accountHours, color: '#0078d4' },
      { name: 'Contact', value: contactHours, color: '#8764b8' },
    ];

    const approvalStatusData: StatusDatum[] = [
      { name: 'Active', value: totalHours - pendingHours - approvedHours, color: STATUS_COLORS.Active },
      { name: 'Pending', value: pendingHours, color: STATUS_COLORS.Pending },
      { name: 'Approved', value: approvedHours, color: STATUS_COLORS.Approved },
    ].filter((d) => d.value > 0);

    const topClients: TopClientDatum[] = Array.from(clientTotals.entries())
      .map(([name, hours]) => ({ name, hours }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    return {
      kpis: [
        { title: 'Total hours logged', value: formatHours(totalHours), label: 'Across all entries', variant: 'default' },
        { title: "This week's hours", value: formatHours(thisWeekHours), label: 'Current Monday to Sunday', variant: 'default' },
        { title: 'Average hours/week', value: formatHours(averageWeekHours), label: 'Last 8 completed weeks', variant: 'default' },
        { title: 'Unique clients', value: String(uniqueClients.size), label: 'Distinct account and contact names', variant: 'default' },
        { title: 'Pending approval', value: formatHours(pendingHours), label: 'Hours awaiting approval', variant: 'pending' },
        { title: 'Approved', value: formatHours(approvedHours), label: 'Hours approved', variant: 'approved' },
      ] as { title: string; value: string; label: string; variant: 'default' | 'pending' | 'approved' }[],
      hoursPerWeek,
      workTypeData,
      approvalStatusData,
      topClients,
      dayTotals,
      workTypeTotal: accountHours + contactHours,
    };
  }, [entries, clientsMap]);

  if (entries.length === 0) {
    return (
      <DashboardCard title="Personal dashboard" className={styles.emptyCard}>
        <Text className={styles.emptyTitle}>Log some time entries to see your dashboard.</Text>
        <Text className={styles.emptyText}>Once you have entries, your KPIs and charts will appear here.</Text>
      </DashboardCard>
    );
  }

  return (
    <div className={styles.root}>
      {/* KPI cards — top 4 general, bottom 2 approval-specific */}
      <Text className={styles.sectionLabel}>Overview</Text>
      <div className={styles.kpiGrid}>
        {dashboardData.kpis.slice(0, 4).map((kpi) => (
          <DashboardCard key={kpi.title} title={kpi.title}>
            <Text className={styles.kpiValue}>{kpi.value}</Text>
            <Text className={styles.kpiLabel}>{kpi.label}</Text>
          </DashboardCard>
        ))}
      </div>

      <Text className={styles.sectionLabel}>Approval status</Text>
      <div className={styles.kpiGrid}>
        {dashboardData.kpis.slice(4).map((kpi) => (
          <DashboardCard key={kpi.title} title={kpi.title}>
            <Text className={kpi.variant === 'pending' ? styles.kpiValuePending : styles.kpiValueApproved}>
              {kpi.value}
            </Text>
            <Text className={styles.kpiLabel}>{kpi.label}</Text>
          </DashboardCard>
        ))}
      </div>

      <div className={styles.chartGrid}>
        {/* Stacked bar: active / pending / approved per week */}
        <DashboardCard title="Hours per week" className={styles.chartCard}>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardData.hoursPerWeek}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip formatter={formatTooltipValue} />
                <Legend iconType="circle" iconSize={8} />
                <ReferenceLine
                  y={WORKWEEK_TARGET_HOURS}
                  stroke={tokens.colorNeutralStrokeAccessible}
                  strokeDasharray="6 6"
                  label={{ value: '40h target', position: 'insideTopRight', fill: tokens.colorNeutralForeground2 }}
                />
                <Bar dataKey="active" name="Active" stackId="a" fill={STATUS_COLORS.Active} />
                <Bar dataKey="pending" name="Pending" stackId="a" fill={STATUS_COLORS.Pending} />
                <Bar dataKey="approved" name="Approved" stackId="a" fill={STATUS_COLORS.Approved} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </DashboardCard>

        {/* Approval status donut */}
        <DashboardCard title="Approval status breakdown" className={styles.chartCard}>
          <div className={styles.pieWrapper}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip formatter={formatTooltipValue} />
                <Pie
                  data={dashboardData.approvalStatusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={3}
                  labelLine={false}
                  label={renderPieLabel}
                >
                  {dashboardData.approvalStatusData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className={styles.pieCenter}>
              <Text className={styles.pieCenterValue}>{formatHours(dashboardData.workTypeTotal)}</Text>
              <Text className={styles.pieCenterLabel}>Total logged</Text>
            </div>
          </div>
          <div className={styles.legendRow}>
            {dashboardData.approvalStatusData.map((item) => (
              <div key={item.name} className={styles.legendItem}>
                <span className={styles.legendDot} style={{ backgroundColor: item.color }} />
                <Text>{item.name}</Text>
              </div>
            ))}
          </div>
        </DashboardCard>

        {/* Work type split donut */}
        <DashboardCard title="Work type split" className={styles.chartCard}>
          <div className={styles.pieWrapper}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip formatter={formatTooltipValue} />
                <Pie
                  data={dashboardData.workTypeData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={3}
                  labelLine={false}
                  label={renderPieLabel}
                >
                  {dashboardData.workTypeData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className={styles.pieCenter}>
              <Text className={styles.pieCenterValue}>{formatHours(dashboardData.workTypeTotal)}</Text>
              <Text className={styles.pieCenterLabel}>Total logged</Text>
            </div>
          </div>
          <div className={styles.legendRow}>
            {dashboardData.workTypeData.map((item) => (
              <div key={item.name} className={styles.legendItem}>
                <span className={styles.legendDot} style={{ backgroundColor: item.color }} />
                <Text>{item.name}</Text>
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard title="Top clients" className={styles.chartCard}>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardData.topClients} layout="vertical" margin={{ left: 16, right: 8 }}>
                <defs>
                  <linearGradient id={TOP_CLIENTS_GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0078d4" />
                    <stop offset="100%" stopColor="#8764b8" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={110} />
                <Tooltip formatter={formatTooltipValue} />
                <Bar dataKey="hours" fill={`url(#${TOP_CLIENTS_GRADIENT_ID})`} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </DashboardCard>

        <DashboardCard title="Hours by day of week" className={styles.chartCard}>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardData.dayTotals}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip formatter={formatTooltipValue} />
                <ReferenceLine
                  y={DAILY_TARGET_HOURS}
                  stroke={tokens.colorNeutralStrokeAccessible}
                  strokeDasharray="6 6"
                  label={{ value: '8h target', position: 'insideTopRight', fill: tokens.colorNeutralForeground2 }}
                />
                <Bar dataKey="hours" fill="#0078d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </DashboardCard>
      </div>

      <Text className={styles.sectionLabel}>Leaderboard</Text>
      <div className={styles.chartGrid}>
        <TopEmployeesChart />
      </div>
    </div>
  );
}
