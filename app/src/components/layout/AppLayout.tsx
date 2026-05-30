import { makeStyles, tokens, TabList, Tab, Button, Text, Tooltip } from '@fluentui/react-components';
import {
  ClockRegular,
  AddRegular,
  ListRegular,
  CalendarWeekStartRegular,
  DocumentTextRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
  DataBarVerticalRegular,
  CheckmarkCircleRegular,
  PeopleRegular,
} from '@fluentui/react-icons';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100%',
    minHeight: '100vh',
    backgroundColor: tokens.colorNeutralBackground3,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `14px ${tokens.spacingHorizontalXL}`,
    background: 'linear-gradient(135deg, #0078d4 0%, #005a9e 100%)',
    flexShrink: 0,
    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
  },
  titleArea: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  titleIcon: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: '24px',
    display: 'flex',
    alignItems: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightSemibold,
    letterSpacing: '-0.2px',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightRegular,
    paddingLeft: tokens.spacingHorizontalXS,
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  darkToggleBtn: {
    color: 'rgba(255,255,255,0.85)',
    ':hover': {
      color: '#ffffff',
      backgroundColor: 'rgba(255,255,255,0.15)',
    },
  },
  newEntryBtn: {
    color: '#0078d4',
    backgroundColor: '#ffffff',
    fontWeight: tokens.fontWeightSemibold,
    ':hover': {
      backgroundColor: '#f0f8ff',
      color: '#005a9e',
    },
  },
  nav: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke1}`,
    paddingLeft: tokens.spacingHorizontalL,
    flexShrink: 0,
  },
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: tokens.spacingHorizontalL,
    maxWidth: '1200px',
    width: '100%',
    alignSelf: 'center',
    boxSizing: 'border-box',
  },
});

interface AppLayoutProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onNewEntry: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  children: ReactNode;
}

export function AppLayout({ activeTab, onTabChange, onNewEntry, darkMode, onToggleDarkMode, children }: AppLayoutProps) {
  const styles = useStyles();

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <span className={styles.titleIcon}><ClockRegular /></span>
          <Text className={styles.title}>Time Registration</Text>
          <Text className={styles.subtitle}>Track your hours</Text>
        </div>
        <div className={styles.headerActions}>
          <Tooltip content={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} relationship="label">
            <Button
              appearance="subtle"
              className={styles.darkToggleBtn}
              icon={darkMode ? <WeatherSunnyRegular /> : <WeatherMoonRegular />}
              onClick={onToggleDarkMode}
            />
          </Tooltip>
          <Button
            appearance="primary"
            className={styles.newEntryBtn}
            icon={<AddRegular />}
            onClick={onNewEntry}
          >
            Log Time
          </Button>
        </div>
      </div>

      <div className={styles.nav}>
        <TabList
          selectedValue={activeTab}
          onTabSelect={(_, data) => onTabChange(data.value as string)}
        >
          <Tab value="list" icon={<ListRegular />}>Time Entries</Tab>
          <Tab value="week" icon={<CalendarWeekStartRegular />}>Week Overview</Tab>
          <Tab value="timesheets" icon={<DocumentTextRegular />}>Timesheets</Tab>
          <Tab value="dashboard" icon={<DataBarVerticalRegular />}>Dashboard</Tab>
          <Tab value="approval" icon={<CheckmarkCircleRegular />}>Approval</Tab>
          <Tab value="clients" icon={<PeopleRegular />}>Clients</Tab>
        </TabList>
      </div>

      <div className={styles.content}>{children}</div>
    </div>
  );
}
