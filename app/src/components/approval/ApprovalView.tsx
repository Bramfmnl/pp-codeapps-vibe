import { useMemo, useState } from 'react';
import {
  makeStyles,
  tokens,
  Table,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TableBody,
  TableCell,
  Badge,
  Button,
  Spinner,
  Text,
  MessageBar,
  MessageBarBody,
} from '@fluentui/react-components';
import type { TimeEntry, LookupOption } from '../../types';
import { useApprovalQueue } from '../../hooks/useApprovalQueue';
import { useSystemUsers } from '../../hooks/useSystemUsers';
import { formatHours } from '../../utils/timeUtils';
import { formatDateHeading } from '../../utils/dateUtils';

const PENDING_APPROVAL = 342940001 as const;
const APPROVED = 342940002 as const;
const ACTIVE = 1 as const;

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
  },
  toggleGroup: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaText: {
    color: tokens.colorNeutralForeground3,
  },
  group: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden',
    boxShadow: tokens.shadow4,
    borderLeft: `4px solid ${tokens.colorBrandBackground}`,
  },
  groupHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    background: 'linear-gradient(to right, rgba(0, 120, 212, 0.08) 0%, transparent 60%)',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    flexWrap: 'wrap',
  },
  groupMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  hoursBadge: {
    minWidth: '76px',
    justifyContent: 'center',
  },
  description: {
    color: tokens.colorNeutralForeground2,
  },
  actionCell: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: tokens.spacingHorizontalS,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalM,
    padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalXL}`,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow2,
  },
});

interface ApprovalViewProps {
  currentUserId: string | null;
  accounts: LookupOption[];
  contacts: LookupOption[];
  clientsMap: Map<string, string>;
}

function getStatusLabel(statuscode?: number | null) {
  switch (statuscode) {
    case PENDING_APPROVAL:
      return 'Pending approval';
    case APPROVED:
      return 'Approved';
    case ACTIVE:
      return 'Active';
    case 2:
      return 'Inactive';
    default:
      return 'Unknown';
  }
}

function getStatusColor(statuscode?: number | null) {
  switch (statuscode) {
    case PENDING_APPROVAL:
      return 'warning' as const;
    case APPROVED:
      return 'success' as const;
    default:
      return 'subtle' as const;
  }
}

export function ApprovalView({ currentUserId, accounts, contacts, clientsMap }: ApprovalViewProps) {
  const styles = useStyles();
  const [showAll, setShowAll] = useState(false);
  const [approvingEntryIds, setApprovingEntryIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const { pendingEntries, allApprovalEntries, loading, error, approveEntry, refetch } = useApprovalQueue(
    currentUserId,
    accounts,
    contacts
  );
  const { users: systemUsers } = useSystemUsers();

  const usersMap = useMemo(() => {
    const map = new Map<string, string>();
    systemUsers.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [systemUsers]);

  const visibleEntries = showAll ? allApprovalEntries : pendingEntries;

  const groupedEntries = useMemo(() => {
    const groups = new Map<string, { name: string; entries: TimeEntry[] }>();

    visibleEntries.forEach((entry) => {
      const ownerKey = entry._owninguser_value ?? 'unknown';
      const ownerName = usersMap.get(ownerKey) ?? entry.owneridname ?? 'Unknown submitter';
      const existing = groups.get(ownerKey);
      if (existing) {
        existing.entries.push(entry);
      } else {
        groups.set(ownerKey, { name: ownerName, entries: [entry] });
      }
    });

    return Array.from(groups.entries());
  }, [visibleEntries, usersMap]);

  const handleApprove = async (entryId: string) => {
    setActionError(null);
    setApprovingEntryIds((current) => ({ ...current, [entryId]: true }));

    try {
      await approveEntry(entryId);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setApprovingEntryIds((current) => {
        const next = { ...current };
        delete next[entryId];
        return next;
      });
    }
  };

  if (!currentUserId) {
    return (
      <MessageBar intent="info">
        <MessageBarBody>
          No time entries found to identify your account. Log a time entry first, then check this tab.
        </MessageBarBody>
      </MessageBar>
    );
  }

  if (loading) {
    return <Spinner label="Loading approval queue..." style={{ marginTop: 40 }} />;
  }

  if (error) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>{error}</MessageBarBody>
      </MessageBar>
    );
  }

  return (
    <div className={styles.root}>
      {actionError && (
        <MessageBar intent="error">
          <MessageBarBody>{actionError}</MessageBarBody>
        </MessageBar>
      )}

      <div className={styles.toolbar}>
        <div>
          <Text size={500} weight="semibold">Approval queue</Text>
          <div>
            <Text className={styles.metaText}>
              Review time entries where you are configured as approver.
            </Text>
          </div>
        </div>

        <div className={styles.toggleGroup}>
          <Button appearance={showAll ? 'subtle' : 'primary'} onClick={() => setShowAll(false)}>
            Pending ({pendingEntries.length})
          </Button>
          <Button appearance={showAll ? 'primary' : 'subtle'} onClick={() => setShowAll(true)}>
            All ({allApprovalEntries.length})
          </Button>
          <Button appearance="subtle" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
      </div>

      {groupedEntries.length === 0 ? (
        <div className={styles.empty}>
          <Text size={500} weight="semibold">No approval entries</Text>
          <Text className={styles.metaText}>
            {showAll ? 'You are not assigned to approve any time entries yet.' : 'You have no pending approvals.'}
          </Text>
        </div>
      ) : (
        groupedEntries.map(([ownerKey, { name: submitterName, entries: submitterEntries }]) => (
          <div key={ownerKey} className={styles.group}>
            <div className={styles.groupHeader}>
              <div className={styles.groupMeta}>
                <Text size={400} weight="semibold">{submitterName}</Text>
                <Text className={styles.metaText}>
                  {submitterEntries.length} {submitterEntries.length === 1 ? 'entry' : 'entries'}
                </Text>
              </div>
              <Badge appearance="tint" color="brand">
                {showAll ? 'All statuses' : 'Pending only'}
              </Badge>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell style={{ width: 220 }}>Date</TableHeaderCell>
                  <TableHeaderCell style={{ width: 120 }}>Hours</TableHeaderCell>
                  <TableHeaderCell>Description</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell style={{ width: 150 }}>Status</TableHeaderCell>
                  <TableHeaderCell style={{ width: 150 }}></TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submitterEntries.map((entry) => {
                  const entryId = entry.vibe_timeentryid;
                  const isApproving = Boolean(approvingEntryIds[entryId]);
                  const clientName =
                    (entry._vibe_account_value ? clientsMap.get(entry._vibe_account_value) : undefined)
                    ?? entry.vibe_accountname
                    ?? (entry._vibe_contact_value ? clientsMap.get(entry._vibe_contact_value) : undefined)
                    ?? entry.vibe_contactname
                    ?? '—';
                  const dateLabel = entry.vibe_date
                    ? formatDateHeading(entry.vibe_date.split('T')[0])
                    : '—';
                  const statusLabel = getStatusLabel(entry.statuscode as number | undefined);
                  const statusColor = getStatusColor(entry.statuscode as number | undefined);

                  return (
                    <TableRow key={entryId}>
                      <TableCell>
                        <Text>{dateLabel}</Text>
                      </TableCell>
                      <TableCell>
                        <Badge className={styles.hoursBadge} appearance="filled" color={statusColor as any}>
                          {formatHours(entry.vibe_hours)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Text className={styles.description}>
                          {entry.vibe_description ?? <em style={{ color: tokens.colorNeutralForeground4 }}>No description</em>}
                        </Text>
                      </TableCell>
                      <TableCell>
                        <Text>{clientName}</Text>
                      </TableCell>
                      <TableCell>
                        <Badge appearance="tint" color={statusColor as any}>
                          {statusLabel}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className={styles.actionCell}>
                          {isApproving && <Spinner size="tiny" />}
                          {entry.statuscode === PENDING_APPROVAL && (
                            <Button
                              size="small"
                              appearance="primary"
                              disabled={isApproving}
                              onClick={() => void handleApprove(entryId)}
                            >
                              Approve
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ))
      )}
    </div>
  );
}
