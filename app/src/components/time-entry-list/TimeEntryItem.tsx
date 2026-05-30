import { makeStyles, tokens, Button, TableRow, TableCell, Text, Badge } from '@fluentui/react-components';
import { EditRegular, DeleteRegular, BuildingRegular, PersonRegular } from '@fluentui/react-icons';
import { Vibe_timeentriesstatuscode, Vibe_timeentriesvibe_entry_type } from '../../generated/models/Vibe_timeentriesModel';
import type { TimeEntry } from '../../types';
import { formatHours } from '../../utils/timeUtils';

const useStyles = makeStyles({
  row: {
    ':hover': {
      backgroundColor: tokens.colorNeutralBackground2,
    },
  },
  actions: {
    display: 'flex',
    gap: tokens.spacingHorizontalXS,
    justifyContent: 'flex-end',
  },
  description: {
    color: tokens.colorNeutralForeground2,
  },
  hoursBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    padding: '2px 10px',
    borderRadius: tokens.borderRadiusMedium,
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase200,
    whiteSpace: 'nowrap',
  },
  clientCell: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  clientIcon: {
    color: tokens.colorNeutralForeground3,
    fontSize: '14px',
    display: 'flex',
  },
});

interface TimeEntryItemProps {
  entry: TimeEntry;
  onEdit: (entry: TimeEntry) => void;
  onDelete: (id: string) => void;
  clientsMap: Map<string, string>;
}

export function TimeEntryItem({ entry, onEdit, onDelete, clientsMap }: TimeEntryItemProps) {
  const styles = useStyles();

  const entryTypeLabel =
    entry.vibe_entry_type != null
      ? Vibe_timeentriesvibe_entry_type[entry.vibe_entry_type]
      : undefined;

  const clientName =
    (entry._vibe_account_value ? clientsMap.get(entry._vibe_account_value) : undefined)
    ?? entry.vibe_accountname
    ?? (entry._vibe_contact_value ? clientsMap.get(entry._vibe_contact_value) : undefined)
    ?? entry.vibe_contactname
    ?? '—';
  const isAccount = entryTypeLabel === 'Account';
  const statusCode = entry.statuscode;
  const statusBadgeProps =
    statusCode != null && statusCode in Vibe_timeentriesstatuscode
      ? statusCode === 342940001
        ? { color: 'warning' as const, text: 'Pending Approval' }
        : statusCode === 342940002
          ? { color: 'success' as const, text: 'Approved' }
          : statusCode === 2
            ? { color: 'subtle' as const, text: 'Inactive' }
            : { color: 'informative' as const, text: 'Active' }
      : { color: 'informative' as const, text: 'Active' };

  const handleDelete = () => {
    if (window.confirm('Delete this time entry?')) {
      onDelete(entry.vibe_timeentryid);
    }
  };

  return (
    <TableRow className={styles.row}>
      <TableCell>
        <span className={styles.hoursBadge}>{formatHours(entry.vibe_hours)}</span>
      </TableCell>
      <TableCell>
        <Text className={styles.description}>{entry.vibe_description ?? <em style={{ color: tokens.colorNeutralForeground4 }}>No description</em>}</Text>
      </TableCell>
      <TableCell>
        {entryTypeLabel && (
          <Badge
            color={isAccount ? 'brand' : 'informative'}
            appearance="tint"
          >
            {entryTypeLabel}
          </Badge>
        )}
      </TableCell>
      <TableCell>
        <div className={styles.clientCell}>
          <span className={styles.clientIcon}>
            {isAccount ? <BuildingRegular /> : <PersonRegular />}
          </span>
          <Text>{clientName}</Text>
        </div>
      </TableCell>
      <TableCell>
        {statusBadgeProps && (
          <Badge color={statusBadgeProps.color} appearance="tint" size="small">
            {statusBadgeProps.text}
          </Badge>
        )}
      </TableCell>
      <TableCell>
        <div className={styles.actions}>
          <Button
            size="small"
            appearance="subtle"
            icon={<EditRegular />}
            onClick={() => onEdit(entry)}
            title="Edit"
          />
          <Button
            size="small"
            appearance="subtle"
            icon={<DeleteRegular />}
            onClick={handleDelete}
            title="Delete"
          />
        </div>
      </TableCell>
    </TableRow>
  );
}
