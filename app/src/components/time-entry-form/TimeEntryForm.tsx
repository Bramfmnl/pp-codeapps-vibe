import { useState, useEffect } from 'react';
import {
  makeStyles,
  tokens,
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Field,
  Input,
  Dropdown,
  Combobox,
  Option,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  Divider,
} from '@fluentui/react-components';
import { AddRegular, PersonAddRegular, BuildingRegular, EditRegular } from '@fluentui/react-icons';
import type { TimeEntry } from '../../types';
import type { Vibe_timeentriesBase } from '../../generated/models/Vibe_timeentriesModel';
import type { AccountsBase } from '../../generated/models/AccountsModel';
import { AccountsService } from '../../generated/services/AccountsService';
import { ContactsService } from '../../generated/services/ContactsService';
import { useAccounts } from '../../hooks/useAccounts';
import { useContacts } from '../../hooks/useContacts';
import { useSystemUsers } from '../../hooks/useSystemUsers';
import { ENTRY_TYPE } from '../../types';
import { toISODateString } from '../../utils/dateUtils';

const useStyles = makeStyles({
  fields: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    paddingTop: tokens.spacingVerticalS,
  },
  comboRow: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
    alignItems: 'flex-end',
  },
  comboWrapper: {
    flex: 1,
  },
  inlineCreate: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
  },
  inlineCreateTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    color: tokens.colorBrandForeground1,
  },
  inlineCreateRow: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
  },
  inlineCreateActions: {
    display: 'flex',
    gap: tokens.spacingHorizontalS,
    paddingTop: tokens.spacingVerticalXS,
  },
  hoursRow: {
    display: 'flex',
    gap: tokens.spacingHorizontalM,
  },
  hoursField: {
    flex: 1,
  },
  dateField: {
    flex: 1,
  },
});

interface TimeEntryFormProps {
  entry: TimeEntry | null;
  onSave: (record: Omit<Vibe_timeentriesBase, 'vibe_timeentryid'>) => Promise<void>;
  onCancel: () => void;
  getOrCreateTimesheet: (date: Date) => Promise<string>;
  onLookupCreated?: () => void;
}

export function TimeEntryForm({ entry, onSave, onCancel, getOrCreateTimesheet, onLookupCreated }: TimeEntryFormProps) {
  const styles = useStyles();
  const { accounts } = useAccounts();
  const { contacts } = useContacts();
  const { users: systemUsers, loading: systemUsersLoading } = useSystemUsers();

  const todayISO = toISODateString(new Date());

  // Form state
  const [date, setDate] = useState(todayISO);
  const [hours, setHours] = useState('1');
  const [description, setDescription] = useState('');
  const [entryType, setEntryType] = useState<100000000 | 100000001>(ENTRY_TYPE.ACCOUNT);
  const [accountId, setAccountId] = useState('');
  const [accountInput, setAccountInput] = useState('');
  const [contactId, setContactId] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick-create state
  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountApprover, setNewAccountApprover] = useState('');
  const [newAccountApproverInput, setNewAccountApproverInput] = useState('');
  const [showCreateContact, setShowCreateContact] = useState(false);
  const [newContactFirst, setNewContactFirst] = useState('');
  const [newContactLast, setNewContactLast] = useState('');
  const [newContactApprover, setNewContactApprover] = useState('');
  const [newContactApproverInput, setNewContactApproverInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Quick-edit client state
  const [showEditAccount, setShowEditAccount] = useState(false);
  const [editAccountName, setEditAccountName] = useState('');
  const [editAccountApprover, setEditAccountApprover] = useState('');
  const [editAccountApproverInput, setEditAccountApproverInput] = useState('');
  const [showEditContact, setShowEditContact] = useState(false);
  const [editContactFirst, setEditContactFirst] = useState('');
  const [editContactLast, setEditContactLast] = useState('');
  const [editContactApprover, setEditContactApprover] = useState('');
  const [editContactApproverInput, setEditContactApproverInput] = useState('');
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (entry) {
      setDate(entry.vibe_date?.split('T')[0] ?? todayISO);
      setHours(String(entry.vibe_hours ?? 1));
      setDescription(entry.vibe_description ?? '');
      setEntryType((entry.vibe_entry_type as 100000000 | 100000001) ?? ENTRY_TYPE.ACCOUNT);
      setAccountId(entry._vibe_account_value ?? '');
      setAccountInput(
        entry.vibe_accountname
        ?? accounts.find(a => a.id === entry._vibe_account_value)?.name
        ?? ''
      );
      setContactId(entry._vibe_contact_value ?? '');
      setContactInput(
        entry.vibe_contactname
        ?? contacts.find(c => c.id === entry._vibe_contact_value)?.name
        ?? ''
      );
    }
  }, [entry, accounts, contacts]); // eslint-disable-line react-hooks/exhaustive-deps

  const validate = (): string | null => {
    const h = parseFloat(hours);
    if (isNaN(h) || h <= 0) return 'Hours must be greater than 0';
    if (entryType === ENTRY_TYPE.ACCOUNT && !accountId) return 'Please select or create an account';
    if (entryType === ENTRY_TYPE.CONTACT && !contactId) return 'Please select or create a contact';
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) { setFormError(err); return; }
    setFormError(null);
    setSaving(true);
    try {
      const entryDate = new Date(date + 'T00:00:00');
      const timesheetId = await getOrCreateTimesheet(entryDate);
      const record: Record<string, unknown> = {
        vibe_date: date,
        vibe_hours: parseFloat(hours),
        vibe_description: description || undefined,
        vibe_entry_type: entryType,
        statecode: 0,
        'vibe_Timesheet@odata.bind': `/vibe_timesheets(${timesheetId})`,
      };
      if (entryType === ENTRY_TYPE.ACCOUNT) {
        record['vibe_Account@odata.bind'] = `/accounts(${accountId})`;
      } else {
        record['vibe_Contact@odata.bind'] = `/contacts(${contactId})`;
      }
      await onSave(record as unknown as Omit<Vibe_timeentriesBase, 'vibe_timeentryid'>);
    } catch (e) {
      setFormError(String(e));
      setSaving(false);
    }
  };

  const handleEntryTypeChange = (_: unknown, data: { optionValue?: string }) => {
    setEntryType(parseInt(data.optionValue ?? '') as 100000000 | 100000001);
    setAccountId(''); setAccountInput('');
    setContactId(''); setContactInput('');
    setShowCreateAccount(false);
    setNewAccountName('');
    setNewAccountApprover('');
    setNewAccountApproverInput('');
    setShowCreateContact(false);
    setNewContactFirst('');
    setNewContactLast('');
    setNewContactApprover('');
    setNewContactApproverInput('');
    setCreateError(null);
  };

  const handleCreateAccount = async () => {
    if (!newAccountName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const accountRecord: Record<string, unknown> = {
        name: newAccountName.trim(),
        statecode: 0,
      };
      if (newAccountApprover) {
        accountRecord['vibe_approverid@odata.bind'] = `/systemusers(${newAccountApprover})`;
      }
      const result = await AccountsService.create(accountRecord as unknown as Omit<AccountsBase, 'accountid'>);
      const id = result.data?.accountid ?? '';
      if (id) {
        setAccountId(id);
        setAccountInput(newAccountName.trim());
        onLookupCreated?.();
      }
      setShowCreateAccount(false);
      setNewAccountName('');
      setNewAccountApprover('');
      setNewAccountApproverInput('');
    } catch (e) {
      setCreateError(String(e));
    } finally {
      setCreating(false);
    }
  };

  const handleCreateContact = async () => {
    if (!newContactLast.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const fullName = [newContactFirst.trim(), newContactLast.trim()].filter(Boolean).join(' ');
      const contactRecord: Record<string, unknown> = {
        firstname: newContactFirst.trim() || undefined,
        lastname: newContactLast.trim(),
        statecode: 0,
      };
      if (newContactApprover) {
        contactRecord['vibe_Approver@odata.bind'] = `/systemusers(${newContactApprover})`;
      }
      const result = await ContactsService.create(contactRecord as any);
      const id = result.data?.contactid ?? '';
      if (id) {
        setContactId(id);
        setContactInput(fullName);
        onLookupCreated?.();
      }
      setShowCreateContact(false);
      setNewContactFirst('');
      setNewContactLast('');
      setNewContactApprover('');
      setNewContactApproverInput('');
    } catch (e) {
      setCreateError(String(e));
    } finally {
      setCreating(false);
    }
  };

  const filteredAccounts = accounts.filter(a =>
    a.name.toLowerCase().includes(accountInput.toLowerCase())
  );
  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(contactInput.toLowerCase())
  );
  const filteredAccountApprovers = systemUsers.filter(u =>
    u.name.toLowerCase().includes(newAccountApproverInput.toLowerCase())
  );
  const filteredContactApprovers = systemUsers.filter(u =>
    u.name.toLowerCase().includes(newContactApproverInput.toLowerCase())
  );
  const filteredEditAccountApprovers = systemUsers.filter(u =>
    u.name.toLowerCase().includes(editAccountApproverInput.toLowerCase())
  );
  const filteredEditContactApprovers = systemUsers.filter(u =>
    u.name.toLowerCase().includes(editContactApproverInput.toLowerCase())
  );

  const openEditAccount = () => {
    const acc = accounts.find(a => a.id === accountId);
    setEditAccountName(acc?.name ?? accountInput);
    const approverName = acc?.approverId ? (systemUsers.find(u => u.id === acc.approverId)?.name ?? '') : '';
    setEditAccountApprover(acc?.approverId ?? '');
    setEditAccountApproverInput(approverName);
    setEditError(null);
    setShowEditAccount(true);
  };

  const openEditContact = () => {
    const cont = contacts.find(c => c.id === contactId);
    const parts = (cont?.name ?? contactInput).split(' ');
    setEditContactFirst(parts.length > 1 ? parts.slice(0, -1).join(' ') : '');
    setEditContactLast(parts[parts.length - 1] ?? '');
    const approverName = cont?.approverId ? (systemUsers.find(u => u.id === cont.approverId)?.name ?? '') : '';
    setEditContactApprover(cont?.approverId ?? '');
    setEditContactApproverInput(approverName);
    setEditError(null);
    setShowEditContact(true);
  };

  const handleEditAccount = async () => {
    if (!accountId || !editAccountName.trim()) return;
    setEditing(true);
    setEditError(null);
    try {
      const fields: Record<string, unknown> = { name: editAccountName.trim() };
      if (editAccountApprover) {
        fields['vibe_approverid@odata.bind'] = `/systemusers(${editAccountApprover})`;
      }
      await AccountsService.update(accountId, fields as any);
      setAccountInput(editAccountName.trim());
      onLookupCreated?.();
      setShowEditAccount(false);
    } catch (e) {
      setEditError(String(e));
    } finally {
      setEditing(false);
    }
  };

  const handleEditContact = async () => {
    if (!contactId || !editContactLast.trim()) return;
    setEditing(true);
    setEditError(null);
    try {
      const fullName = [editContactFirst.trim(), editContactLast.trim()].filter(Boolean).join(' ');
      const fields: Record<string, unknown> = {
        firstname: editContactFirst.trim() || undefined,
        lastname: editContactLast.trim(),
      };
      if (editContactApprover) {
        fields['vibe_Approver@odata.bind'] = `/systemusers(${editContactApprover})`;
      }
      await ContactsService.update(contactId, fields as any);
      setContactInput(fullName);
      onLookupCreated?.();
      setShowEditContact(false);
    } catch (e) {
      setEditError(String(e));
    } finally {
      setEditing(false);
    }
  };

  return (
    <Dialog open onOpenChange={(_e, data) => { if (!data.open) onCancel(); }}>
      <DialogSurface style={{ maxWidth: 520 }}>
        <DialogBody>
          <DialogTitle>{entry ? 'Edit Time Entry' : 'Log Time'}</DialogTitle>
          <DialogContent>
            <div className={styles.fields}>
              {formError && (
                <MessageBar intent="error">
                  <MessageBarBody>{formError}</MessageBarBody>
                </MessageBar>
              )}

              <div className={styles.hoursRow}>
                <Field label="Date" required className={styles.dateField}>
                  <Input type="date" value={date} onChange={(_, d) => setDate(d.value)} />
                </Field>
                <Field label="Hours" required className={styles.hoursField}>
                  <Input
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={hours}
                    onChange={(_, d) => setHours(d.value)}
                    contentAfter={<Text size={200}>h</Text>}
                  />
                </Field>
              </div>

              <Field label="Description">
                <Input
                  value={description}
                  onChange={(_, d) => setDescription(d.value)}
                  placeholder="What did you work on?"
                />
              </Field>

              <Field label="Work type" required>
                <Dropdown
                  value={entryType === ENTRY_TYPE.ACCOUNT ? 'Account' : 'Contact'}
                  selectedOptions={[String(entryType)]}
                  onOptionSelect={handleEntryTypeChange}
                >
                  <Option value="100000000">Account</Option>
                  <Option value="100000001">Contact</Option>
                </Dropdown>
              </Field>

              {entryType === ENTRY_TYPE.ACCOUNT && (
                <Field label="Account" required>
                  {!showCreateAccount && !showEditAccount ? (
                    <div className={styles.comboRow}>
                      <div className={styles.comboWrapper}>
                        <Combobox
                          placeholder="Type to search accounts..."
                          value={accountInput}
                          selectedOptions={accountId ? [accountId] : []}
                          onChange={(e) => { setAccountInput(e.target.value); setAccountId(''); setShowEditAccount(false); }}
                          onOptionSelect={(_, data) => { setAccountId(data.optionValue ?? ''); setAccountInput(data.optionText ?? ''); }}
                        >
                          {filteredAccounts.slice(0, 50).map(a => (
                            <Option key={a.id} value={a.id} text={a.name}>{a.name}</Option>
                          ))}
                        </Combobox>
                      </div>
                      {accountId && (
                        <Button
                          icon={<EditRegular />}
                          size="small"
                          appearance="subtle"
                          title="Edit this account"
                          onClick={openEditAccount}
                        >
                          Edit
                        </Button>
                      )}
                      <Button
                        icon={<BuildingRegular />}
                        size="small"
                        appearance="subtle"
                        title="Create new account"
                        onClick={() => setShowCreateAccount(true)}
                      >
                        New
                      </Button>
                    </div>
                  ) : showEditAccount ? (
                    <div className={styles.inlineCreate}>
                      <div className={styles.inlineCreateTitle}>
                        <EditRegular />
                        <Text weight="semibold" size={200}>Edit account</Text>
                      </div>
                      <Field label="Account name" required>
                        <Input
                          autoFocus
                          value={editAccountName}
                          onChange={(_, d) => setEditAccountName(d.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleEditAccount()}
                        />
                      </Field>
                      <Field label="Approver">
                        <Combobox
                          placeholder="Select approver (optional)"
                          value={editAccountApproverInput}
                          selectedOptions={editAccountApprover ? [editAccountApprover] : []}
                          onChange={(e) => { setEditAccountApproverInput(e.target.value); setEditAccountApprover(''); }}
                          onOptionSelect={(_, data) => {
                            setEditAccountApprover(data.optionValue ?? '');
                            setEditAccountApproverInput(data.optionText ?? '');
                          }}
                        >
                          {filteredEditAccountApprovers.slice(0, 50).map(user => (
                            <Option key={user.id} value={user.id} text={user.name}>{user.name}</Option>
                          ))}
                        </Combobox>
                      </Field>
                      {editError && (
                        <Text size={100} style={{ color: tokens.colorStatusDangerForeground1 }}>{editError}</Text>
                      )}
                      <div className={styles.inlineCreateActions}>
                        <Button
                          size="small"
                          appearance="primary"
                          onClick={handleEditAccount}
                          disabled={editing || !editAccountName.trim()}
                          icon={editing ? <Spinner size="tiny" /> : undefined}
                        >
                          {editing ? 'Saving…' : 'Save account'}
                        </Button>
                        <Button size="small" onClick={() => { setShowEditAccount(false); setEditError(null); }}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.inlineCreate}>
                      <div className={styles.inlineCreateTitle}>
                        <AddRegular />
                        <Text weight="semibold" size={200}>Create new account</Text>
                      </div>
                      <Field label="Account name" required>
                        <Input
                          autoFocus
                          placeholder="e.g. Contoso Ltd."
                          value={newAccountName}
                          onChange={(_, d) => setNewAccountName(d.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleCreateAccount()}
                        />
                      </Field>
                      <Field label="Approver">
                        <Combobox
                          placeholder="Select approver (optional)"
                          value={newAccountApproverInput}
                          selectedOptions={newAccountApprover ? [newAccountApprover] : []}
                          onChange={(e) => { setNewAccountApproverInput(e.target.value); setNewAccountApprover(''); }}
                          onOptionSelect={(_, data) => {
                            setNewAccountApprover(data.optionValue ?? '');
                            setNewAccountApproverInput(data.optionText ?? '');
                          }}
                        >
                          {systemUsersLoading && (
                            <Option disabled text="Loading approvers...">Loading approvers...</Option>
                          )}
                          {!systemUsersLoading && filteredAccountApprovers.slice(0, 50).map(user => (
                            <Option key={user.id} value={user.id} text={user.name}>{user.name}</Option>
                          ))}
                        </Combobox>
                      </Field>
                      {createError && (
                        <Text size={100} style={{ color: tokens.colorStatusDangerForeground1 }}>{createError}</Text>
                      )}
                      <div className={styles.inlineCreateActions}>
                        <Button
                          size="small"
                          appearance="primary"
                          onClick={handleCreateAccount}
                          disabled={creating || !newAccountName.trim()}
                          icon={creating ? <Spinner size="tiny" /> : undefined}
                        >
                          {creating ? 'Creating…' : 'Create account'}
                        </Button>
                        <Button size="small" onClick={() => {
                          setShowCreateAccount(false);
                          setNewAccountName('');
                          setNewAccountApprover('');
                          setNewAccountApproverInput('');
                          setCreateError(null);
                        }}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </Field>
              )}

              {entryType === ENTRY_TYPE.CONTACT && (
                <Field label="Contact" required>
                  {!showCreateContact && !showEditContact ? (
                    <div className={styles.comboRow}>
                      <div className={styles.comboWrapper}>
                        <Combobox
                          placeholder="Type to search contacts..."
                          value={contactInput}
                          selectedOptions={contactId ? [contactId] : []}
                          onChange={(e) => { setContactInput(e.target.value); setContactId(''); setShowEditContact(false); }}
                          onOptionSelect={(_, data) => { setContactId(data.optionValue ?? ''); setContactInput(data.optionText ?? ''); }}
                        >
                          {filteredContacts.slice(0, 50).map(c => (
                            <Option key={c.id} value={c.id} text={c.name}>{c.name}</Option>
                          ))}
                        </Combobox>
                      </div>
                      {contactId && (
                        <Button
                          icon={<EditRegular />}
                          size="small"
                          appearance="subtle"
                          title="Edit this contact"
                          onClick={openEditContact}
                        >
                          Edit
                        </Button>
                      )}
                      <Button
                        icon={<PersonAddRegular />}
                        size="small"
                        appearance="subtle"
                        title="Create new contact"
                        onClick={() => setShowCreateContact(true)}
                      >
                        New
                      </Button>
                    </div>
                  ) : showEditContact ? (
                    <div className={styles.inlineCreate}>
                      <div className={styles.inlineCreateTitle}>
                        <EditRegular />
                        <Text weight="semibold" size={200}>Edit contact</Text>
                      </div>
                      <div className={styles.inlineCreateRow}>
                        <Field label="First name" style={{ flex: 1 }}>
                          <Input
                            autoFocus
                            placeholder="First"
                            value={editContactFirst}
                            onChange={(_, d) => setEditContactFirst(d.value)}
                          />
                        </Field>
                        <Field label="Last name" required style={{ flex: 1 }}>
                          <Input
                            placeholder="Last"
                            value={editContactLast}
                            onChange={(_, d) => setEditContactLast(d.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleEditContact()}
                          />
                        </Field>
                      </div>
                      <Field label="Approver">
                        <Combobox
                          placeholder="Select approver (optional)"
                          value={editContactApproverInput}
                          selectedOptions={editContactApprover ? [editContactApprover] : []}
                          onChange={(e) => { setEditContactApproverInput(e.target.value); setEditContactApprover(''); }}
                          onOptionSelect={(_, data) => {
                            setEditContactApprover(data.optionValue ?? '');
                            setEditContactApproverInput(data.optionText ?? '');
                          }}
                        >
                          {filteredEditContactApprovers.slice(0, 50).map(user => (
                            <Option key={user.id} value={user.id} text={user.name}>{user.name}</Option>
                          ))}
                        </Combobox>
                      </Field>
                      {editError && (
                        <Text size={100} style={{ color: tokens.colorStatusDangerForeground1 }}>{editError}</Text>
                      )}
                      <div className={styles.inlineCreateActions}>
                        <Button
                          size="small"
                          appearance="primary"
                          onClick={handleEditContact}
                          disabled={editing || !editContactLast.trim()}
                          icon={editing ? <Spinner size="tiny" /> : undefined}
                        >
                          {editing ? 'Saving…' : 'Save contact'}
                        </Button>
                        <Button size="small" onClick={() => { setShowEditContact(false); setEditError(null); }}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.inlineCreate}>
                      <div className={styles.inlineCreateTitle}>
                        <AddRegular />
                        <Text weight="semibold" size={200}>Create new contact</Text>
                      </div>
                      <div className={styles.inlineCreateRow}>
                        <Field label="First name" style={{ flex: 1 }}>
                          <Input
                            autoFocus
                            placeholder="First"
                            value={newContactFirst}
                            onChange={(_, d) => setNewContactFirst(d.value)}
                          />
                        </Field>
                        <Field label="Last name" required style={{ flex: 1 }}>
                          <Input
                            placeholder="Last"
                            value={newContactLast}
                            onChange={(_, d) => setNewContactLast(d.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleCreateContact()}
                          />
                        </Field>
                      </div>
                      <Field label="Approver">
                        <Combobox
                          placeholder="Select approver (optional)"
                          value={newContactApproverInput}
                          selectedOptions={newContactApprover ? [newContactApprover] : []}
                          onChange={(e) => { setNewContactApproverInput(e.target.value); setNewContactApprover(''); }}
                          onOptionSelect={(_, data) => {
                            setNewContactApprover(data.optionValue ?? '');
                            setNewContactApproverInput(data.optionText ?? '');
                          }}
                        >
                          {systemUsersLoading && (
                            <Option disabled text="Loading approvers...">Loading approvers...</Option>
                          )}
                          {!systemUsersLoading && filteredContactApprovers.slice(0, 50).map(user => (
                            <Option key={user.id} value={user.id} text={user.name}>{user.name}</Option>
                          ))}
                        </Combobox>
                      </Field>
                      {createError && (
                        <Text size={100} style={{ color: tokens.colorStatusDangerForeground1 }}>{createError}</Text>
                      )}
                      <div className={styles.inlineCreateActions}>
                        <Button
                          size="small"
                          appearance="primary"
                          onClick={handleCreateContact}
                          disabled={creating || !newContactLast.trim()}
                          icon={creating ? <Spinner size="tiny" /> : undefined}
                        >
                          {creating ? 'Creating…' : 'Create contact'}
                        </Button>
                        <Button size="small" onClick={() => {
                          setShowCreateContact(false);
                          setNewContactFirst('');
                          setNewContactLast('');
                          setNewContactApprover('');
                          setNewContactApproverInput('');
                          setCreateError(null);
                        }}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </Field>
              )}

              <Divider />
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
            <Button appearance="primary" onClick={handleSave} disabled={saving}>
              {saving ? <Spinner size="tiny" /> : entry ? 'Save changes' : 'Log time'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}


