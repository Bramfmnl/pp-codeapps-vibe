import { makeStyles, tokens, Text, Table, TableHeader, TableHeaderCell, TableRow, TableBody } from '@fluentui/react-components';
import { CalendarLtrRegular } from '@fluentui/react-icons';
import { TimeEntryItem } from './TimeEntryItem';
import type { TimeEntry } from '../../types';
import { formatDateHeading } from '../../utils/dateUtils';
import { formatHours, sumHours } from '../../utils/timeUtils';

const useStyles = makeStyles({
  group: {
    marginBottom: tokens.spacingVerticalL,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden',
    boxShadow: tokens.shadow4,
    borderLeft: `4px solid ${tokens.colorBrandBackground}`,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    background: 'linear-gradient(to right, rgba(0, 120, 212, 0.07) 0%, transparent 60%)',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  dateIcon: {
    color: tokens.colorBrandForeground1,
    fontSize: '18px',
    display: 'flex',
  },
  totalBadge: {
    backgroundColor: tokens.colorBrandBackground,
    color: '#ffffff',
    padding: '3px 12px',
    borderRadius: tokens.borderRadiusMedium,
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase200,
  },
});

interface TimeEntryGroupProps {
  date: string;
  entries: TimeEntry[];
  onEdit: (entry: TimeEntry) => void;
  onDelete: (id: string) => void;
  clientsMap: Map<string, string>;
}

export function TimeEntryGroup({ date, entries, onEdit, onDelete, clientsMap }: TimeEntryGroupProps) {
  const styles = useStyles();
  const total = sumHours(entries.map((e) => e.vibe_hours));

  return (
    <div className={styles.group}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.dateIcon}><CalendarLtrRegular /></span>
          <Text weight="semibold" size={400}>{formatDateHeading(date)}</Text>
          <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
            · {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </Text>
        </div>
        <span className={styles.totalBadge}>{formatHours(total)}</span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHeaderCell style={{ width: 90 }}>Hours</TableHeaderCell>
            <TableHeaderCell>Description</TableHeaderCell>
            <TableHeaderCell style={{ width: 100 }}>Type</TableHeaderCell>
            <TableHeaderCell>Client</TableHeaderCell>
            <TableHeaderCell style={{ width: 140 }}>Status</TableHeaderCell>
            <TableHeaderCell style={{ width: 90 }}></TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((e) => (
            <TimeEntryItem
              key={e.vibe_timeentryid}
              entry={e}
              onEdit={onEdit}
              onDelete={onDelete}
              clientsMap={clientsMap}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
