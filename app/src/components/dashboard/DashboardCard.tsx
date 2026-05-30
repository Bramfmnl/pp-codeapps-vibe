import type { ReactNode } from 'react';
import { makeStyles, tokens, Text } from '@fluentui/react-components';

const useStyles = makeStyles({
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow4,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100%',
  },
  header: {
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    background: 'linear-gradient(to right, rgba(0, 120, 212, 0.06) 0%, transparent 65%)',
  },
  body: {
    padding: tokens.spacingHorizontalL,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    flex: 1,
  },
});

export interface DashboardCardProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function DashboardCard({ title, children, className }: DashboardCardProps) {
  const styles = useStyles();

  return (
    <section className={className ? `${styles.card} ${className}` : styles.card}>
      <div className={styles.header}>
        <Text weight="semibold">{title}</Text>
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
