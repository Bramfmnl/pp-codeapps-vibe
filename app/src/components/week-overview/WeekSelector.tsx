import { useRef } from 'react';
import { makeStyles, tokens, Button, Text } from '@fluentui/react-components';
import { CalendarRegular } from '@fluentui/react-icons';
import { getWeekStart, getWeekLabel, toISODateString } from '../../utils/dateUtils';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  labelButton: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    height: '32px',
    padding: `0 ${tokens.spacingHorizontalS}`,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    cursor: 'pointer',
    userSelect: 'none',
  },
  hiddenDateInput: {
    position: 'absolute',
    opacity: '0',
    pointerEvents: 'none',
    width: '1px',
    height: '1px',
  },
});

interface WeekSelectorProps {
  weekStart: Date;
  onChange: (weekStart: Date) => void;
}

export function WeekSelector({ weekStart, onChange }: WeekSelectorProps) {
  const styles = useStyles();
  const inputRef = useRef<HTMLInputElement>(null);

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

  const handleLabelClick = () => inputRef.current?.showPicker?.();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const picked = new Date(e.target.value + 'T00:00:00');
      onChange(getWeekStart(picked));
    }
  };

  return (
    <div className={styles.root}>
      <Button appearance="subtle" onClick={() => onChange(getWeekStart(new Date()))} title="Go to current week">
        Today
      </Button>
      <Button appearance="subtle" onClick={goToPrev}>‹</Button>
      <div className={styles.labelButton} onClick={handleLabelClick} role="button" tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleLabelClick()}>
        <CalendarRegular fontSize={16} />
        <Text weight="semibold">{getWeekLabel(weekStart)}</Text>
        <input
          ref={inputRef}
          type="date"
          lang="en-GB"
          className={styles.hiddenDateInput}
          value={toISODateString(weekStart)}
          onChange={handleInputChange}
          tabIndex={-1}
        />
      </div>
      <Button appearance="subtle" onClick={goToNext}>›</Button>
    </div>
  );
}
