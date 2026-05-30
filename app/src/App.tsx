import { useState, useCallback, useMemo } from 'react';
import { FluentProvider, webLightTheme, webDarkTheme } from '@fluentui/react-components';
import { AppLayout } from './components/layout/AppLayout';
import { TimeEntryList } from './components/time-entry-list/TimeEntryList';
import { WeekOverview } from './components/week-overview/WeekOverview';
import { TimesheetView } from './components/timesheet-view/TimesheetView';
import { TimeEntryForm } from './components/time-entry-form/TimeEntryForm';
import { Dashboard } from './components/dashboard/Dashboard';
import { ApprovalView } from './components/approval/ApprovalView';
import { ClientsView } from './components/clients/ClientsView';
import { useTimeEntries } from './hooks/useTimeEntries';
import { useTimesheets } from './hooks/useTimesheets';
import { useAccounts } from './hooks/useAccounts';
import { useContacts } from './hooks/useContacts';
import { useCurrentUser } from './hooks/useCurrentUser';
import type { TimeEntry } from './types';
import type { Vibe_timeentriesBase } from './generated/models/Vibe_timeentriesModel';

type Tab = 'list' | 'week' | 'timesheets' | 'dashboard' | 'approval' | 'clients';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('list');
  const [formOpen, setFormOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try { return localStorage.getItem('pp-dark-mode') === 'true'; } catch { return false; }
  });

  const { entries, loading, error, refetch: refetchEntries, createEntry, updateEntry, deleteEntry } = useTimeEntries();
  const { timesheets, loading: tsLoading, getOrCreateForWeek, submitTimesheet, updateNotes } = useTimesheets();
  const { accounts, refetch: refetchAccounts } = useAccounts();
  const { contacts, refetch: refetchContacts } = useContacts();
  const { userId: currentUserId } = useCurrentUser(entries);

  // After submitting a timesheet, entries' statuscodes change → refresh them
  const handleTimesheetSubmit = useCallback(async (id: string, hours: number) => {
    await submitTimesheet(id, hours);
    await refetchEntries();
  }, [submitTimesheet, refetchEntries]);

  const clientsMap = useMemo(() => {
    const map = new Map<string, string>();
    accounts.forEach((a) => map.set(a.id, a.name));
    contacts.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [accounts, contacts]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      try { localStorage.setItem('pp-dark-mode', String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const handleEdit = (entry: TimeEntry) => {
    setEditEntry(entry);
    setFormOpen(true);
  };

  const handleNew = () => {
    setEditEntry(null);
    setFormOpen(true);
  };

  const handleSave = async (record: Omit<Vibe_timeentriesBase, 'vibe_timeentryid'>) => {
    if (editEntry) {
      await updateEntry(editEntry.vibe_timeentryid, record);
    } else {
      await createEntry(record);
    }
    setFormOpen(false);
  };

  return (
    <FluentProvider theme={darkMode ? webDarkTheme : webLightTheme} style={{ width: '100%', height: '100%' }}>
      <AppLayout
        activeTab={activeTab}
        onTabChange={(t) => setActiveTab(t as Tab)}
        onNewEntry={handleNew}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
      >
        {activeTab === 'list' && (
          <TimeEntryList
            entries={entries}
            loading={loading}
            error={error}
            onEdit={handleEdit}
            onDelete={deleteEntry}
            clientsMap={clientsMap}
          />
        )}
        {activeTab === 'week' && <WeekOverview entries={entries} />}
        {activeTab === 'timesheets' && (
          <TimesheetView
            timesheets={timesheets}
            entries={entries}
            loading={tsLoading}
            onSubmit={handleTimesheetSubmit}
            onUpdateNotes={updateNotes}
            clientsMap={clientsMap}
          />
        )}
        {activeTab === 'dashboard' && <Dashboard entries={entries} clientsMap={clientsMap} />}
        {activeTab === 'approval' && (
          <ApprovalView
            currentUserId={currentUserId}
            accounts={accounts}
            contacts={contacts}
            clientsMap={clientsMap}
          />
        )}
        {activeTab === 'clients' && (
          <ClientsView
            accounts={accounts}
            contacts={contacts}
            entries={entries}
            onRefetchAccounts={refetchAccounts}
            onRefetchContacts={refetchContacts}
          />
        )}
      </AppLayout>

      {formOpen && (
        <TimeEntryForm
          entry={editEntry}
          onSave={handleSave}
          onCancel={() => setFormOpen(false)}
          getOrCreateTimesheet={getOrCreateForWeek}
          onLookupCreated={() => { refetchAccounts(); refetchContacts(); }}
        />
      )}
    </FluentProvider>
  );
}

export default App;
