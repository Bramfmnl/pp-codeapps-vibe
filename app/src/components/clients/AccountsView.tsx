import { useMemo, useState } from 'react';
import {
  Button,
  Combobox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Input,
  Option,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AccountsBase } from '../../generated/models/AccountsModel';
import { AccountsService } from '../../generated/services/AccountsService';
import { useSystemUsers } from '../../hooks/useSystemUsers';
import type { LookupOption, TimeEntry } from '../../types';
import { getWeekLabel, getWeekStart, toISODateString } from '../../utils/dateUtils';
import { formatHours, sumHours } from '../../utils/timeUtils';

const NO_APPROVER_LABEL = 'No approver';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  tableCard: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden',
    boxShadow: tokens.shadow4,
  },
  tableWrapper: {
    overflowX: 'auto',
  },
  headerCellRight: {
    textAlign: 'right',
    width: '120px',
  },
  cellRight: {
    textAlign: 'right',
  },
  row: {
    cursor: 'pointer',
    '&:hover > *': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalS,
    padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalXL}`,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow2,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  emptyText: {
    color: tokens.colorNeutralForeground2,
  },
  dialogSurface: {
    width: '800px',
    maxWidth: '800px',
  },
  dialogContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  kpiRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalM,
  },
  kpiItem: {
    flex: '1 1 180px',
    minWidth: '180px',
    padding: tokens.spacingVerticalM,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  kpiValue: {
    display: 'block',
    color: tokens.colorBrandForeground1,
    fontSize: tokens.fontSizeHero700,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightHero700,
  },
  kpiLabel: {
    display: 'block',
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    marginTop: tokens.spacingVerticalXXS,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  sectionTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  chartContainer: {
    width: '100%',
    height: '220px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  fieldLabel: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  errorText: {
    color: tokens.colorStatusDangerForeground1,
  },
});

interface AccountsViewProps {
  accounts: LookupOption[];
  entries: TimeEntry[];
  onRefetch: () => void;
}

interface AccountRowData {
  account: LookupOption;
  totalHours: number;
  entryCount: number;
}

function getEntryDate(entry: TimeEntry): Date | null {
  if (!entry.vibe_date) {
    return null;
  }

  const parsed = new Date(`${entry.vibe_date.split('T')[0]}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function AccountsView({ accounts, entries, onRefetch }: AccountsViewProps) {
  const styles = useStyles();
  const { users, loading: usersLoading } = useSystemUsers();
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editApproverId, setEditApproverId] = useState('');
  const [editApproverInput, setEditApproverInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const usersMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((user) => map.set(user.id, user.name));
    return map;
  }, [users]);

  const entriesByAccountId = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();

    entries.forEach((entry) => {
      if (!entry._vibe_account_value) {
        return;
      }

      const current = map.get(entry._vibe_account_value) ?? [];
      current.push(entry);
      map.set(entry._vibe_account_value, current);
    });

    return map;
  }, [entries]);

  const accountRows = useMemo<AccountRowData[]>(() => {
    return [...accounts]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((account) => {
        const accountEntries = entriesByAccountId.get(account.id) ?? [];
        return {
          account,
          totalHours: sumHours(accountEntries.map((entry) => entry.vibe_hours)),
          entryCount: accountEntries.length,
        };
      });
  }, [accounts, entriesByAccountId]);

  const selectedAccount = useMemo(
    () => accounts.find((account) => account.id === selectedAccountId) ?? null,
    [accounts, selectedAccountId]
  );

  const selectedEntries = useMemo(
    () => (selectedAccount ? entriesByAccountId.get(selectedAccount.id) ?? [] : []),
    [entriesByAccountId, selectedAccount]
  );

  const resolvedApproverInput =
    editApproverInput || (selectedAccount?.approverId && editApproverId === selectedAccount.approverId
      ? usersMap.get(selectedAccount.approverId) ?? ''
      : '');

  const filteredUsers = useMemo(() => {
    const query = editApproverInput.trim().toLowerCase();
    if (!query || query === NO_APPROVER_LABEL.toLowerCase()) {
      return users;
    }

    return users.filter((user) => user.name.toLowerCase().includes(query));
  }, [editApproverInput, users]);

  const detailData = useMemo(() => {
    const totalHours = sumHours(selectedEntries.map((entry) => entry.vibe_hours));
    const uniqueWeeks = new Set<string>();

    selectedEntries.forEach((entry) => {
      const entryDate = getEntryDate(entry);
      if (entryDate) {
        uniqueWeeks.add(toISODateString(getWeekStart(entryDate)));
      }
    });

    const weekStarts = Array.from({ length: 12 }, (_, i) => {
      const date = getWeekStart(new Date());
      date.setDate(date.getDate() - i * 7);
      return date;
    }).reverse();

    const weeklyHours = weekStarts.map((weekStart) => {
      const weekEnd = addDays(weekStart, 7);
      const hours = sumHours(
        selectedEntries
          .filter((entry) => {
            const entryDate = getEntryDate(entry);
            return entryDate ? entryDate >= weekStart && entryDate < weekEnd : false;
          })
          .map((entry) => entry.vibe_hours)
      );

      return {
        label: weekStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        weekLabel: getWeekLabel(weekStart),
        hours,
      };
    });

    return {
      totalHours,
      entryCount: selectedEntries.length,
      uniqueWeeks: uniqueWeeks.size,
      weeklyHours,
    };
  }, [selectedEntries]);

  const openAccount = (account: LookupOption) => {
    setSelectedAccountId(account.id);
    setEditName(account.name);
    setEditApproverId(account.approverId ?? '');
    setEditApproverInput(account.approverId ? usersMap.get(account.approverId) ?? '' : NO_APPROVER_LABEL);
    setSaveError(null);
    setSaving(false);
  };

  const closeDialog = () => {
    if (saving) {
      return;
    }
    setSelectedAccountId(null);
    setEditName('');
    setEditApproverId('');
    setEditApproverInput('');
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!selectedAccount) {
      return;
    }

    const trimmedName = editName.trim();
    if (!trimmedName) {
      setSaveError('Account name is required.');
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const updatedFields = {
        name: trimmedName,
        'vibe_approverid@odata.bind': editApproverId ? `/systemusers(${editApproverId})` : null,
      } as Partial<Omit<AccountsBase, 'accountid'>> & { 'vibe_approverid@odata.bind'?: string | null };

      await AccountsService.update(selectedAccount.id, updatedFields as Partial<Omit<AccountsBase, 'accountid'>>);
      onRefetch();
      setSelectedAccountId(null);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Failed to update account.');
    } finally {
      setSaving(false);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Text className={styles.emptyTitle}>No accounts yet</Text>
        <Text className={styles.emptyText}>Accounts will appear here once they are available in Dataverse.</Text>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.tableCard}>
        <div className={styles.tableWrapper}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Approver</TableHeaderCell>
                <TableHeaderCell className={styles.headerCellRight}>Total Hours</TableHeaderCell>
                <TableHeaderCell className={styles.headerCellRight}>Entries</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accountRows.map(({ account, totalHours, entryCount }) => (
                <TableRow
                  key={account.id}
                  className={styles.row}
                  onClick={() => openAccount(account)}
                >
                  <TableCell>
                    <Text weight="semibold">{account.name}</Text>
                  </TableCell>
                  <TableCell>{account.approverId ? (usersMap.get(account.approverId) ?? '—') : '—'}</TableCell>
                  <TableCell className={styles.cellRight}>{formatHours(totalHours)}</TableCell>
                  <TableCell className={styles.cellRight}>{entryCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={Boolean(selectedAccount)} onOpenChange={(_, data) => { if (!data.open) closeDialog(); }}>
        <DialogSurface className={styles.dialogSurface}>
          <DialogBody>
            <DialogTitle>{selectedAccount?.name ?? 'Account details'}</DialogTitle>
            <DialogContent className={styles.dialogContent}>
              <div className={styles.kpiRow}>
                <div className={styles.kpiItem}>
                  <Text className={styles.kpiValue}>{formatHours(detailData.totalHours)}</Text>
                  <Text className={styles.kpiLabel}>Total Hours</Text>
                </div>
                <div className={styles.kpiItem}>
                  <Text className={styles.kpiValue}>{detailData.entryCount}</Text>
                  <Text className={styles.kpiLabel}>Total Entries</Text>
                </div>
                <div className={styles.kpiItem}>
                  <Text className={styles.kpiValue}>{detailData.uniqueWeeks}</Text>
                  <Text className={styles.kpiLabel}>Unique Weeks</Text>
                </div>
              </div>

              <div className={styles.section}>
                <Text className={styles.sectionTitle}>Weekly hours</Text>
                <div className={styles.chartContainer}>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={detailData.weeklyHours}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(value) => formatHours(Number(value) || 0)}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.weekLabel ?? ''}
                      />
                      <Bar dataKey="hours" fill="#0078d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={styles.section}>
                <Text className={styles.sectionTitle}>Edit account</Text>
                <div className={styles.form}>
                  <div className={styles.field}>
                    <Text className={styles.fieldLabel}>Account name</Text>
                    <Input value={editName} onChange={(_, data) => setEditName(data.value)} />
                  </div>

                  <div className={styles.field}>
                    <Text className={styles.fieldLabel}>Approver</Text>
                    <Combobox
                      placeholder="Search approver"
                      value={resolvedApproverInput}
                      selectedOptions={editApproverId ? [editApproverId] : []}
                      onChange={(event) => {
                        setEditApproverInput(event.target.value);
                        setEditApproverId('');
                      }}
                      onOptionSelect={(_, data) => {
                        const nextValue = data.optionValue ?? '';
                        if (!nextValue) {
                          setEditApproverId('');
                          setEditApproverInput(NO_APPROVER_LABEL);
                          return;
                        }
                        setEditApproverId(nextValue);
                        setEditApproverInput(data.optionText ?? '');
                      }}
                    >
                      <Option value="" text={NO_APPROVER_LABEL}>{NO_APPROVER_LABEL}</Option>
                      {usersLoading && <Option disabled text="Loading approvers...">Loading approvers...</Option>}
                      {!usersLoading && filteredUsers.map((user) => (
                        <Option key={user.id} value={user.id} text={user.name}>{user.name}</Option>
                      ))}
                    </Combobox>
                  </div>

                  {saveError && <Text className={styles.errorText}>{saveError}</Text>}
                </div>
              </div>
            </DialogContent>
            <DialogActions>
              <Button appearance="subtle" onClick={closeDialog} disabled={saving}>Cancel</Button>
              <Button appearance="primary" onClick={handleSave} disabled={saving || !editName.trim()}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </div>
  );
}
