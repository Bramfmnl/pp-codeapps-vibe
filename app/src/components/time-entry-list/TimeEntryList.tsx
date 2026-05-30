import { makeStyles, tokens, Spinner, MessageBar, MessageBarBody, Text } from '@fluentui/react-components';
import { ClockRegular } from '@fluentui/react-icons';
import { TimeEntryGroup } from './TimeEntryGroup';
import type { TimeEntry } from '../../types';
import { groupByDate } from '../../utils/dateUtils';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalXL}`,
    gap: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow2,
    marginTop: tokens.spacingVerticalXL,
  },
  emptyIcon: {
    fontSize: '48px',
    color: tokens.colorBrandForeground2,
    display: 'flex',
    opacity: 0.6,
  },
});

interface TimeEntryListProps {
  entries: TimeEntry[];
  loading: boolean;
  error: string | null;
  onEdit: (entry: TimeEntry) => void;
  onDelete: (id: string) => void;
  clientsMap: Map<string, string>;
}

export function TimeEntryList({ entries, loading, error, onEdit, onDelete, clientsMap }: TimeEntryListProps) {
  const styles = useStyles();

  if (loading) return <Spinner label="Loading time entries..." style={{ marginTop: 40 }} />;

  if (error) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>{error}</MessageBarBody>
      </MessageBar>
    );
  }

  if (entries.length === 0) {
    return (
      <div className={styles.empty}>
        <span className={styles.emptyIcon}><ClockRegular /></span>
        <Text size={500} weight="semibold" style={{ color: tokens.colorNeutralForeground2 }}>
          No time entries yet
        </Text>
        <Text size={300} style={{ color: tokens.colorNeutralForeground3, textAlign: 'center' }}>
          Click <strong>Log Time</strong> in the top-right corner to record your first entry.
        </Text>
      </div>
    );
  }

  const grouped = groupByDate(entries);

  return (
    <div className={styles.root}>
      {grouped.map(([date, group]) => (
        <TimeEntryGroup
          key={date}
          date={date}
          entries={group}
          onEdit={onEdit}
          onDelete={onDelete}
          clientsMap={clientsMap}
        />
      ))}
    </div>
  );
}
