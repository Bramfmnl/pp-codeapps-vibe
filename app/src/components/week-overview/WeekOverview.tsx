import { useState } from 'react';
import {
  makeStyles,
  mergeClasses,
  tokens,
  Text,
  Table,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TableBody,
  TableCell,
  ProgressBar,
  MessageBar,
  MessageBarBody,
} from '@fluentui/react-components';
import { WeekSelector } from './WeekSelector';
import type { TimeEntry } from '../../types';
import { getWeekStart, getWeekDays, isInWeek } from '../../utils/dateUtils';
import { formatHours, sumHours } from '../../utils/timeUtils';

const TARGET_HOURS = 8;
const WEEKLY_TARGET_HOURS = 40;
const WARNING_COLOR = '#f7a800';
const SUCCESS_COLOR = '#107c10';
const OVERTIME_COLOR = '#d83b01';
const WARNING_BACKGROUND = 'rgba(247, 168, 0, 0.06)';
const SUCCESS_BACKGROUND = 'rgba(16, 124, 16, 0.06)';
const OVERTIME_BACKGROUND = 'rgba(216, 59, 1, 0.06)';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden',
    boxShadow: tokens.shadow4,
  },
  tableWrapper: {
    padding: `0 0 ${tokens.spacingVerticalS}`,
  },
  numericHeaderCell: {
    textAlign: 'right',
  },
  entriesHeaderCell: {
    textAlign: 'right',
    width: '70px',
  },
  hoursHeaderCell: {
    textAlign: 'right',
    width: '80px',
  },
  progressCell: {
    minWidth: '120px',
  },
  rightAlignedCell: {
    textAlign: 'right',
  },
  progressWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  progressBar: {
    flex: '1',
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderTop: `2px solid ${tokens.colorBrandBackground}`,
    background: 'linear-gradient(to right, rgba(0, 120, 212, 0.07) 0%, transparent 60%)',
  },
  totalLabel: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
  },
  totalValue: {
    color: tokens.colorBrandForeground1,
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightBold,
  },
  weekendRow: {
    opacity: '0.55',
  },
  dateText: {
    color: tokens.colorNeutralForeground2,
  },
  emptyText: {
    color: tokens.colorNeutralForeground4,
  },
  defaultHoursValue: {
    color: tokens.colorBrandForeground1,
  },
  warningRow: {
    '& > *': {
      backgroundColor: WARNING_BACKGROUND,
    },
    '& > *:first-child': {
      borderLeft: `4px solid ${WARNING_COLOR}`,
    },
  },
  successRow: {
    '& > *': {
      backgroundColor: SUCCESS_BACKGROUND,
    },
    '& > *:first-child': {
      borderLeft: `4px solid ${SUCCESS_COLOR}`,
    },
  },
  overtimeRow: {
    '& > *': {
      backgroundColor: OVERTIME_BACKGROUND,
    },
    '& > *:first-child': {
      borderLeft: `4px solid ${OVERTIME_COLOR}`,
    },
  },
  warningHoursValue: {
    color: WARNING_COLOR,
  },
  successHoursValue: {
    color: SUCCESS_COLOR,
  },
  overtimeHoursValue: {
    color: OVERTIME_COLOR,
  },
  bannerContainer: {
    padding: `0 ${tokens.spacingHorizontalL} ${tokens.spacingVerticalL}`,
  },
  overflowBanner: {
    display: 'flex',
    alignItems: 'center',
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    border: `1px solid ${OVERTIME_COLOR}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: OVERTIME_BACKGROUND,
  },
  overflowBannerText: {
    color: OVERTIME_COLOR,
    fontWeight: tokens.fontWeightSemibold,
  },
});

interface WeekOverviewProps {
  entries: TimeEntry[];
}

function formatDeltaHours(hours: number): string {
  return `${hours.toFixed(1)}h`;
}

export function WeekOverview({ entries }: WeekOverviewProps) {
  const styles = useStyles();
  const [weekStart, setWeekStart] = useState<Date>(() => getWeekStart(new Date()));

  const weekEntries = entries.filter((e) => isInWeek(e.vibe_date, weekStart));
  const days = getWeekDays(weekStart);

  const weekTotal = sumHours(weekEntries.map((e) => e.vibe_hours));
  const weekDifference = Math.abs(weekTotal - WEEKLY_TARGET_HOURS);

  return (
    <div className={styles.root}>
      <WeekSelector weekStart={weekStart} onChange={setWeekStart} />

      <div className={styles.card}>
        <div className={styles.tableWrapper}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Day</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell className={styles.entriesHeaderCell}>Entries</TableHeaderCell>
                <TableHeaderCell className={styles.progressCell}>Progress</TableHeaderCell>
                <TableHeaderCell className={mergeClasses(styles.numericHeaderCell, styles.hoursHeaderCell)}>Hours</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {days.map(({ iso, label }) => {
                const dayEntries = weekEntries.filter(
                  (e) => e.vibe_date?.startsWith(iso)
                );
                const dayTotal = sumHours(dayEntries.map((e) => e.vibe_hours));
                const progress = Math.min(dayTotal / TARGET_HOURS, 1);
                const isWeekend = label === 'Sat' || label === 'Sun';

                const dayRowClassName = isWeekend
                  ? styles.weekendRow
                  : dayTotal > TARGET_HOURS
                    ? styles.overtimeRow
                    : dayTotal === TARGET_HOURS
                      ? styles.successRow
                      : dayTotal > 0
                        ? styles.warningRow
                        : undefined;

                const hoursValueClassName = isWeekend
                  ? styles.defaultHoursValue
                  : dayTotal > TARGET_HOURS
                    ? styles.overtimeHoursValue
                    : dayTotal === TARGET_HOURS
                      ? styles.successHoursValue
                      : dayTotal > 0
                        ? styles.warningHoursValue
                        : styles.defaultHoursValue;

                return (
                  <TableRow key={iso} className={dayRowClassName}>
                    <TableCell>
                      <Text weight={isWeekend ? 'regular' : 'semibold'}>{label}</Text>
                    </TableCell>
                    <TableCell>
                      <Text className={styles.dateText}>{iso}</Text>
                    </TableCell>
                    <TableCell className={styles.rightAlignedCell}>
                      {dayEntries.length > 0 ? (
                        <Text>{dayEntries.length}</Text>
                      ) : (
                        <Text className={styles.emptyText}>—</Text>
                      )}
                    </TableCell>
                    <TableCell className={styles.progressCell}>
                      {!isWeekend && dayTotal > 0 && (
                        <div className={styles.progressWrapper}>
                          <ProgressBar
                            className={styles.progressBar}
                            value={progress}
                            color={progress >= 1 ? 'success' : 'brand'}
                          />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className={styles.rightAlignedCell}>
                      {dayTotal > 0 ? (
                        <Text weight="semibold" className={hoursValueClassName}>
                          {formatHours(dayTotal)}
                        </Text>
                      ) : (
                        <Text className={styles.emptyText}>—</Text>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {weekTotal === 0 ? (
          <div className={styles.totalRow}>
            <Text className={styles.totalLabel}>Week total</Text>
            <Text className={styles.totalValue}>{formatHours(weekTotal)}</Text>
          </div>
        ) : (
          <div className={styles.bannerContainer}>
            {weekTotal < WEEKLY_TARGET_HOURS ? (
              <MessageBar intent="warning">
                <MessageBarBody>
                  {`Week total: ${formatHours(weekTotal)} — ${formatDeltaHours(weekDifference)} below target (${WEEKLY_TARGET_HOURS}h)`}
                </MessageBarBody>
              </MessageBar>
            ) : weekTotal === WEEKLY_TARGET_HOURS ? (
              <MessageBar intent="success">
                <MessageBarBody>
                  {`Week total: ${formatHours(weekTotal)} — On target! ✓`}
                </MessageBarBody>
              </MessageBar>
            ) : (
              <div className={styles.overflowBanner}>
                <Text className={styles.overflowBannerText}>
                  {`Week total: ${formatHours(weekTotal)} — ${formatDeltaHours(weekDifference)} over target (${WEEKLY_TARGET_HOURS}h)`}
                </Text>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
