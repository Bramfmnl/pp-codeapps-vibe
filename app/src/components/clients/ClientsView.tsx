import { useState } from 'react';
import { makeStyles, tokens, TabList, Tab, Text } from '@fluentui/react-components';
import { BuildingRegular, PersonRegular } from '@fluentui/react-icons';
import { AccountsView } from './AccountsView';
import { ContactsView } from './ContactsView';
import type { LookupOption, TimeEntry } from '../../types';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  subNav: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    boxShadow: tokens.shadow2,
    display: 'inline-flex',
    alignSelf: 'flex-start',
  },
});

type ClientTab = 'accounts' | 'contacts';

interface ClientsViewProps {
  accounts: LookupOption[];
  contacts: LookupOption[];
  entries: TimeEntry[];
  onRefetchAccounts: () => void;
  onRefetchContacts: () => void;
}

export function ClientsView({ accounts, contacts, entries, onRefetchAccounts, onRefetchContacts }: ClientsViewProps) {
  const styles = useStyles();
  const [clientTab, setClientTab] = useState<ClientTab>('accounts');

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <Text size={500} weight="semibold">Clients</Text>
        <Text size={300} style={{ color: tokens.colorNeutralForeground3 }}>
          Manage accounts and contacts, view hours written per client.
        </Text>
      </div>

      <div className={styles.subNav}>
        <TabList
          selectedValue={clientTab}
          onTabSelect={(_, data) => setClientTab(data.value as ClientTab)}
          size="small"
        >
          <Tab value="accounts" icon={<BuildingRegular />}>
            Accounts ({accounts.length})
          </Tab>
          <Tab value="contacts" icon={<PersonRegular />}>
            Contacts ({contacts.length})
          </Tab>
        </TabList>
      </div>

      {clientTab === 'accounts' && (
        <AccountsView accounts={accounts} entries={entries} onRefetch={onRefetchAccounts} />
      )}
      {clientTab === 'contacts' && (
        <ContactsView contacts={contacts} entries={entries} onRefetch={onRefetchContacts} />
      )}
    </div>
  );
}
