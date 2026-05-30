import { makeStyles, tokens, Button, Text } from '@fluentui/react-components';
import { getWeekLabel } from '../../utils/dateUtils';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
  },
  label: {
    minWidth: '200px',
    textAlign: 'center',
  },
});

interface WeekSelectorProps {
  weekStart: Date;
  onChange: (weekStart: Date) => void;
}

export function WeekSelector({ weekStart, onChange }: WeekSelectorProps) {
  const styles = useStyles();

  const goToPrev = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() - 7);
    onChange(d);
  };

  const goToNext = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 7);
    onChange(d);
  };

  return (
    <div className={styles.root}>
      <Button appearance="subtle" onClick={goToPrev}>‹ Prev</Button>
      <Text className={styles.label} weight="semibold">
        {getWeekLabel(weekStart)}
      </Text>
      <Button appearance="subtle" onClick={goToNext}>Next ›</Button>
    </div>
  );
}
