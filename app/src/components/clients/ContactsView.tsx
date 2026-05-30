import { useMemo, useState } from 'react';
import {
  Badge,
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
  Spinner,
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
import type { LookupOption, TimeEntry } from '../../types';
import type { ContactsBase } from '../../generated/models/ContactsModel';
import { ContactsService } from '../../generated/services/ContactsService';
import { useSystemUsers } from '../../hooks/useSystemUsers';
import { getWeekLabel, getWeekStart, toISODateString } from '../../utils/dateUtils';
import { formatHours, sumHours } from '../../utils/timeUtils';

const NO_APPROVER_VALUE = '__none__';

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
    padding: `0 0 ${tokens.spacingVerticalS}`,
  },
  clickableRow: {
    cursor: 'pointer',
    '&:hover > *': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
    },
    '&:focus-visible > *': {
      outline: `2px solid ${tokens.colorBrandStroke1}`,
      outlineOffset: '-2px',
    },
  },
  rightAlignedCell: {
    textAlign: 'right',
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
  },
  emptyText: {
    color: tokens.colorNeutralForeground3,
  },
  dialogSurface: {
    width: '100%',
    maxWidth: '800px',
  },
  dialogLayout: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  sectionHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  sectionMeta: {
    color: tokens.colorNeutralForeground3,
  },
  kpiRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  kpiItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusLarge,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  kpiValue: {
    color: tokens.colorBrandForeground1,
    fontSize: tokens.fontSizeHero700,
    fontWeight: tokens.fontWeightBold,
    lineHeight: tokens.lineHeightHero700,
  },
  kpiLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  chartCard: {
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusLarge,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  chartContainer: {
    height: '220px',
    marginTop: tokens.spacingVerticalM,
  },
  formLayout: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  fieldLabel: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  nameFields: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  errorText: {
    color: tokens.colorStatusDangerForeground1,
  },
  entriesBadge: {
    justifyContent: 'center',
    minWidth: '56px',
  },
});

interface ContactsViewProps {
  contacts: LookupOption[];
  entries: TimeEntry[];
  onRefetch: () => void;
}

interface ContactSummary {
  contact: LookupOption;
  totalHours: number;
  entryCount: number;
}

interface ContactDetailsDialogProps {
  contact: LookupOption;
  contactEntries: TimeEntry[];
  approverName: string;
  onClose: () => void;
  onRefetch: () => void;
}

function parseEntryDate(value?: string): Date | null {
  if (!value) {
    return null;
  }

  return new Date(value.split('T')[0] + 'T00:00:00');
}

function parseContactName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return { firstName: '', lastName: '' };
  }

  if (parts.length === 1) {
    return { firstName: '', lastName: parts[0] };
  }

  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts[parts.length - 1],
  };
}

function ContactDetailsDialog({ contact, contactEntries, approverName, onClose, onRefetch }: ContactDetailsDialogProps) {
  const styles = useStyles();
  const { users, loading: usersLoading } = useSystemUsers();
  const initialNameParts = useMemo(() => parseContactName(contact.name), [contact.name]);
  const [firstName, setFirstName] = useState(initialNameParts.firstName);
  const [lastName, setLastName] = useState(initialNameParts.lastName);
  const [selectedApproverId, setSelectedApproverId] = useState(contact.approverId ?? '');
  const [approverInput, setApproverInput] = useState('');
  const [approverInputDirty, setApproverInputDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const usersMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((user) => map.set(user.id, user.name));
    return map;
  }, [users]);

  const uniqueWeeks = useMemo(() => {
    const weekKeys = new Set<string>();

    contactEntries.forEach((entry) => {
      const entryDate = parseEntryDate(entry.vibe_date);
      if (!entryDate) {
        return;
      }

      weekKeys.add(toISODateString(getWeekStart(entryDate)));
    });

    return weekKeys.size;
  }, [contactEntries]);

  const totalHours = useMemo(() => sumHours(contactEntries.map((entry) => entry.vibe_hours)), [contactEntries]);

  const chartWeeks = useMemo(
    () => Array.from({ length: 12 }, (_, index) => {
      const weekStart = getWeekStart(new Date());
      weekStart.setDate(weekStart.getDate() - index * 7);
      return weekStart;
    }).reverse(),
    []
  );

  const chartData = useMemo(
    () => chartWeeks.map((weekStart) => {
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const hours = sumHours(
        contactEntries
          .filter((entry) => {
            const entryDate = parseEntryDate(entry.vibe_date);
            return entryDate !== null && entryDate >= weekStart && entryDate < weekEnd;
          })
          .map((entry) => entry.vibe_hours)
      );

      return {
        label: weekStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        hours,
      };
    }),
    [chartWeeks, contactEntries]
  );

  const chartRangeLabel = useMemo(() => {
    if (chartWeeks.length === 0) {
      return '';
    }

    return `${getWeekLabel(chartWeeks[0])} → ${getWeekLabel(chartWeeks[chartWeeks.length - 1])}`;
  }, [chartWeeks]);

  const currentApproverName = selectedApproverId
    ? usersMap.get(selectedApproverId) ?? approverName
    : 'No approver';

  const filteredUsers = useMemo(() => {
    const searchValue = (approverInputDirty ? approverInput : '').trim().toLowerCase();

    if (!searchValue) {
      return users;
    }

    return users.filter((user) => user.name.toLowerCase().includes(searchValue));
  }, [approverInput, approverInputDirty, users]);

  const handleSave = async () => {
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();

    if (!trimmedLastName) {
      setSaveError('Last name is required.');
      return;
    }

    const changedFields: Partial<Omit<ContactsBase, 'address1_addressid'>> = {};

    if (trimmedFirstName !== initialNameParts.firstName) {
      changedFields.firstname = trimmedFirstName || undefined;
    }

    if (trimmedLastName !== initialNameParts.lastName) {
      changedFields.lastname = trimmedLastName;
    }

    if ((selectedApproverId || '') !== (contact.approverId || '')) {
      (changedFields as Record<string, string | undefined | null>)['vibe_Approver@odata.bind'] = selectedApproverId
        ? `/systemusers(${selectedApproverId})`
        : null;
    }

    if (Object.keys(changedFields).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await ContactsService.update(contact.id, changedFields as any);
      onRefetch();
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(_event, data) => { if (!data.open) { onClose(); } }}>
      <DialogSurface className={styles.dialogSurface}>
        <DialogBody>
          <DialogTitle>{contact.name}</DialogTitle>
          <DialogContent>
            <div className={styles.dialogLayout}>
              <div className={styles.section}>
                <div className={styles.kpiRow}>
                  <div className={styles.kpiItem}>
                    <Text className={styles.kpiValue}>{formatHours(totalHours)}</Text>
                    <Text className={styles.kpiLabel}>Total Hours</Text>
                  </div>
                  <div className={styles.kpiItem}>
                    <Text className={styles.kpiValue}>{contactEntries.length}</Text>
                    <Text className={styles.kpiLabel}>Total Entries</Text>
                  </div>
                  <div className={styles.kpiItem}>
                    <Text className={styles.kpiValue}>{uniqueWeeks}</Text>
                    <Text className={styles.kpiLabel}>Unique Weeks</Text>
                  </div>
                </div>
              </div>

              <div className={styles.section}>
                <div className={styles.chartCard}>
                  <div className={styles.sectionHeader}>
                    <Text weight="semibold">Weekly hours</Text>
                    <Text className={styles.sectionMeta}>{chartRangeLabel}</Text>
                  </div>
                  <div className={styles.chartContainer}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(value) => formatHours(Number(value) || 0)} />
                        <Bar dataKey="hours" fill="#0078d4" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <Text weight="semibold">Edit contact</Text>
                </div>
                <div className={styles.formLayout}>
                  <div className={styles.nameFields}>
                    <div className={styles.fieldGroup}>
                      <Text className={styles.fieldLabel}>First name</Text>
                      <Input value={firstName} onChange={(_, data) => setFirstName(data.value)} />
                    </div>
                    <div className={styles.fieldGroup}>
                      <Text className={styles.fieldLabel}>Last name</Text>
                      <Input value={lastName} onChange={(_, data) => setLastName(data.value)} />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <Text className={styles.fieldLabel}>Approver</Text>
                    <Combobox
                      placeholder="Search approver"
                      value={approverInputDirty ? approverInput : currentApproverName}
                      selectedOptions={[selectedApproverId || NO_APPROVER_VALUE]}
                      onChange={(event) => {
                        setApproverInputDirty(true);
                        setApproverInput(event.target.value);
                        setSelectedApproverId('');
                      }}
                      onOptionSelect={(_event, data) => {
                        const nextValue = data.optionValue ?? NO_APPROVER_VALUE;
                        const nextText = data.optionText ?? 'No approver';
                        setApproverInputDirty(true);
                        setApproverInput(nextText);
                        setSelectedApproverId(nextValue === NO_APPROVER_VALUE ? '' : nextValue);
                      }}
                    >
                      <Option value={NO_APPROVER_VALUE} text="No approver">No approver</Option>
                      {usersLoading && (
                        <Option disabled text="Loading approvers...">Loading approvers...</Option>
                      )}
                      {!usersLoading && filteredUsers.map((user) => (
                        <Option key={user.id} value={user.id} text={user.name}>{user.name}</Option>
                      ))}
                    </Combobox>
                  </div>

                  {saveError && <Text className={styles.errorText}>{saveError}</Text>}
                </div>
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="subtle" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button appearance="primary" onClick={handleSave} disabled={saving}>
              {saving ? <Spinner size="tiny" /> : 'Save'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

export function ContactsView({ contacts, entries, onRefetch }: ContactsViewProps) {
  const styles = useStyles();
  const { users } = useSystemUsers();
  const [selectedContact, setSelectedContact] = useState<LookupOption | null>(null);

  const usersMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((user) => map.set(user.id, user.name));
    return map;
  }, [users]);

  const contactEntriesMap = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();

    entries.forEach((entry) => {
      if (!entry._vibe_contact_value) {
        return;
      }

      const existing = map.get(entry._vibe_contact_value) ?? [];
      existing.push(entry);
      map.set(entry._vibe_contact_value, existing);
    });

    return map;
  }, [entries]);

  const summaries = useMemo<ContactSummary[]>(() => {
    return [...contacts]
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((contact) => {
        const contactEntries = contactEntriesMap.get(contact.id) ?? [];
        return {
          contact,
          totalHours: sumHours(contactEntries.map((entry) => entry.vibe_hours)),
          entryCount: contactEntries.length,
        };
      });
  }, [contactEntriesMap, contacts]);

  if (contacts.length === 0) {
    return (
      <div className={styles.emptyState}>
        <Text size={500} weight="semibold">No contacts yet</Text>
        <Text className={styles.emptyText}>Create or sync contacts to start reviewing their time entries.</Text>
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
                <TableHeaderCell className={styles.rightAlignedCell}>Total Hours</TableHeaderCell>
                <TableHeaderCell className={styles.rightAlignedCell}>Entries</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.map(({ contact, totalHours, entryCount }) => (
                <TableRow
                  key={contact.id}
                  className={styles.clickableRow}
                  onClick={() => setSelectedContact(contact)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedContact(contact);
                    }
                  }}
                  tabIndex={0}
                >
                  <TableCell>
                    <Text weight="semibold">{contact.name}</Text>
                  </TableCell>
                  <TableCell>{usersMap.get(contact.approverId ?? '') ?? '—'}</TableCell>
                  <TableCell className={styles.rightAlignedCell}>{formatHours(totalHours)}</TableCell>
                  <TableCell className={styles.rightAlignedCell}>
                    <Badge appearance="filled" color="brand" className={styles.entriesBadge}>{entryCount}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {selectedContact && (
        <ContactDetailsDialog
          key={selectedContact.id}
          contact={selectedContact}
          contactEntries={contactEntriesMap.get(selectedContact.id) ?? []}
          approverName={usersMap.get(selectedContact.approverId ?? '') ?? 'No approver'}
          onClose={() => setSelectedContact(null)}
          onRefetch={onRefetch}
        />
      )}
    </div>
  );
}
