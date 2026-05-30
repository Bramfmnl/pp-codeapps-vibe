import { useEffect, useState } from 'react';
import {
  makeStyles,
  tokens,
  Text,
  Spinner,
  Badge,
  Accordion,
  AccordionItem,
  AccordionHeader,
  AccordionPanel,
  Table,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TableBody,
  TableCell,
  MessageBar,
  MessageBarBody,
  Button,
  Textarea,
} from '@fluentui/react-components';
import { DocumentTextRegular, ClockRegular, CheckmarkCircleRegular } from '@fluentui/react-icons';
import type { TimeEntry, Timesheet } from '../../types';
import { Vibe_timesheetsvibe_status } from '../../generated/models/Vibe_timesheetsModel';
import { formatHours, sumHours } from '../../utils/timeUtils';

const DRAFT_STATUS: Vibe_timesheetsvibe_status = 100000000;
const SUBMITTED_STATUS: Vibe_timesheetsvibe_status = 100000001;
const APPROVED_STATUS: Vibe_timesheetsvibe_status = 100000002;
const REJECTED_STATUS: Vibe_timesheetsvibe_status = 100000003;

type GuidanceTone = 'warning' | 'success' | 'overTarget' | 'error';

const useStyles = makeStyles({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  accordionItem: {
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden',
    boxShadow: tokens.shadow4,
    borderLeft: `4px solid ${tokens.colorBrandBackground}`,
    marginBottom: tokens.spacingVerticalS,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
    flex: 1,
  },
  headerIcon: {
    color: tokens.colorBrandForeground1,
    fontSize: '18px',
    display: 'flex',
    flexShrink: 0,
  },
  sheetName: {
    fontWeight: tokens.fontWeightSemibold,
  },
  meta: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  totalChip: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    padding: '2px 10px',
    borderRadius: tokens.borderRadiusMedium,
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase200,
  },
  empty: {
    padding: tokens.spacingVerticalM,
    color: tokens.colorNeutralForeground3,
    fontStyle: 'italic',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: tokens.spacingVerticalM,
    padding: `${tokens.spacingVerticalXXL} ${tokens.spacingHorizontalXL}`,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusLarge,
    boxShadow: tokens.shadow2,
    marginTop: tokens.spacingVerticalXL,
  },
  emptyIcon: {
    fontSize: '48px',
    color: tokens.colorBrandForeground2,
    display: 'flex',
    opacity: 0.6,
  },
  panelContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    paddingTop: tokens.spacingVerticalS,
  },
  tableCellHours: {
    color: tokens.colorBrandForeground1,
  },
  workflowSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralBackground2,
    borderRadius: tokens.borderRadiusLarge,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  pendingLabel: {
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  approvedLabel: {
    color: tokens.colorPaletteGreenForeground2,
    fontWeight: tokens.fontWeightSemibold,
  },
  approvedIcon: {
    color: tokens.colorPaletteGreenForeground2,
    display: 'flex',
    fontSize: '20px',
  },
  guidance: {
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    borderRadius: tokens.borderRadiusMedium,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  guidanceWarning: {
    backgroundColor: tokens.colorPaletteYellowBackground2,
    color: tokens.colorPaletteYellowForeground2,
  },
  guidanceSuccess: {
    backgroundColor: tokens.colorPaletteGreenBackground2,
    color: tokens.colorPaletteGreenForeground2,
  },
  guidanceOverTarget: {
    backgroundColor: tokens.colorPaletteDarkOrangeBackground2,
    color: tokens.colorPaletteDarkOrangeForeground2,
  },
  guidanceError: {
    backgroundColor: tokens.colorPaletteRedBackground2,
    color: tokens.colorPaletteRedForeground1,
  },
  notesSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  notesLabel: {
    color: tokens.colorNeutralForeground2,
    fontWeight: tokens.fontWeightSemibold,
  },
  notesReadOnly: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralBackground1,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  notesPlaceholder: {
    color: tokens.colorNeutralForeground3,
  },
  actionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
  },
  spinnerInline: {
    display: 'flex',
    alignItems: 'center',
  },
});

const statusColor: Record<string, 'brand' | 'success' | 'danger' | 'subtle'> = {
  Draft: 'subtle',
  Submitted: 'brand',
  Approved: 'success',
  Rejected: 'danger',
};

interface TimesheetViewProps {
  timesheets: Timesheet[];
  entries: TimeEntry[];
  loading: boolean;
  onSubmit?: (id: string, totalHours: number) => Promise<void>;
  onUpdateNotes?: (id: string, notes: string) => Promise<void>;
  clientsMap?: Map<string, string>;
}

const formatHourDelta = (hours: number): string => `${Number(hours.toFixed(1))}h`;

const getStatusLabel = (status?: number): string => {
  if (status == null) {
    return 'Draft';
  }

  return Vibe_timesheetsvibe_status[status as Vibe_timesheetsvibe_status] ?? 'Draft';
};

const getHoursGuidance = (totalHours: number): { tone: GuidanceTone; message: string } => {
  if (totalHours < 20) {
    return {
      tone: 'warning',
      message: 'Low hours — submit requires at least 20h',
    };
  }

  if (totalHours < 40) {
    return {
      tone: 'warning',
      message: `${formatHourDelta(40 - totalHours)} below 40h target`,
    };
  }

  if (Math.abs(totalHours - 40) < 0.01) {
    return {
      tone: 'success',
      message: 'On target!',
    };
  }

  if (totalHours <= 60) {
    return {
      tone: 'overTarget',
      message: `${formatHourDelta(totalHours - 40)} over 40h target`,
    };
  }

  return {
    tone: 'error',
    message: 'Over 60h — cannot submit',
  };
};

export function TimesheetView({
  timesheets,
  entries,
  loading,
  onSubmit = async () => {},
  onUpdateNotes = async () => {},
  clientsMap = new Map(),
}: TimesheetViewProps) {
  const styles = useStyles();
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [submittingIds, setSubmittingIds] = useState<Record<string, boolean>>({});
  const [savingNoteIds, setSavingNoteIds] = useState<Record<string, boolean>>({});
  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({});
  const [noteErrors, setNoteErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setNoteDrafts(
      Object.fromEntries(timesheets.map((timesheet) => [timesheet.vibe_timesheetid, timesheet.vibe_notes ?? '']))
    );
  }, [timesheets]);

  const handleSubmit = async (id: string, totalHours: number) => {
    setSubmittingIds((current) => ({ ...current, [id]: true }));
    setSubmitErrors((current) => ({ ...current, [id]: '' }));

    try {
      await onSubmit(id, totalHours);
    } catch (error) {
      setSubmitErrors((current) => ({
        ...current,
        [id]: error instanceof Error ? error.message : 'Failed to submit timesheet.',
      }));
    } finally {
      setSubmittingIds((current) => ({ ...current, [id]: false }));
    }
  };

  const handleSaveNotes = async (id: string) => {
    setSavingNoteIds((current) => ({ ...current, [id]: true }));
    setNoteErrors((current) => ({ ...current, [id]: '' }));

    try {
      await onUpdateNotes(id, noteDrafts[id] ?? '');
    } catch (error) {
      setNoteErrors((current) => ({
        ...current,
        [id]: error instanceof Error ? error.message : 'Failed to save notes.',
      }));
    } finally {
      setSavingNoteIds((current) => ({ ...current, [id]: false }));
    }
  };

  const guidanceClassNames: Record<GuidanceTone, string> = {
    warning: styles.guidanceWarning,
    success: styles.guidanceSuccess,
    overTarget: styles.guidanceOverTarget,
    error: styles.guidanceError,
  };

  if (loading) return <Spinner label="Loading timesheets..." style={{ marginTop: 40 }} />;

  if (timesheets.length === 0) {
    return (
      <div className={styles.emptyState}>
        <span className={styles.emptyIcon}><DocumentTextRegular /></span>
        <Text size={500} weight="semibold" style={{ color: tokens.colorNeutralForeground2 }}>
          No timesheets yet
        </Text>
        <Text size={300} style={{ color: tokens.colorNeutralForeground3, textAlign: 'center' }}>
          Timesheets are created automatically when you log a time entry.
        </Text>
      </div>
    );
  }

  return (
    <Accordion collapsible multiple className={styles.root}>
      {timesheets.map((ts) => {
        const tsEntries = entries.filter(
          (e) => e._vibe_timesheet_value === ts.vibe_timesheetid
        );
        const total = sumHours(tsEntries.map((e) => e.vibe_hours));
        const status = ts.vibe_status ?? DRAFT_STATUS;
        const statusLabel = getStatusLabel(status);
        const isDraft = status === DRAFT_STATUS;
        const isSubmitted = status === SUBMITTED_STATUS;
        const isApproved = status === APPROVED_STATUS;
        const noteValue = noteDrafts[ts.vibe_timesheetid] ?? ts.vibe_notes ?? '';
        const hasNoteChanges = noteValue !== (ts.vibe_notes ?? '');
        const guidance = getHoursGuidance(total);

        return (
          <AccordionItem key={ts.vibe_timesheetid} value={ts.vibe_timesheetid} className={styles.accordionItem}>
            <AccordionHeader>
              <div className={styles.header}>
                <span className={styles.headerIcon}><DocumentTextRegular /></span>
                <Text className={styles.sheetName}>{ts.vibe_name}</Text>
                <Badge color={statusColor[statusLabel] ?? 'subtle'} appearance="tint">
                  {statusLabel}
                </Badge>
                {ts.vibe_start_date && (
                  <Text className={styles.meta}>
                    {ts.vibe_start_date.split('T')[0]} – {ts.vibe_end_date?.split('T')[0]}
                  </Text>
                )}
                <span className={styles.meta}>
                  <ClockRegular />
                  <span className={styles.totalChip}>{formatHours(total)}</span>
                </span>
              </div>
            </AccordionHeader>
            <AccordionPanel>
              <div className={styles.panelContent}>
                {tsEntries.length === 0 ? (
                  <Text className={styles.empty}>No entries linked to this timesheet.</Text>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHeaderCell>Date</TableHeaderCell>
                        <TableHeaderCell>Hours</TableHeaderCell>
                        <TableHeaderCell>Description</TableHeaderCell>
                        <TableHeaderCell>Client</TableHeaderCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tsEntries.map((e) => (
                        <TableRow key={e.vibe_timeentryid}>
                          <TableCell>{e.vibe_date?.split('T')[0] ?? '—'}</TableCell>
                          <TableCell>
                            <Text weight="semibold" className={styles.tableCellHours}>
                              {formatHours(e.vibe_hours)}
                            </Text>
                          </TableCell>
                          <TableCell>{e.vibe_description ?? '—'}</TableCell>
                          <TableCell>
                            {(e._vibe_account_value ? clientsMap.get(e._vibe_account_value) : undefined)
                              ?? e.vibe_accountname
                              ?? (e._vibe_contact_value ? clientsMap.get(e._vibe_contact_value) : undefined)
                              ?? e.vibe_contactname
                              ?? '—'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                <div className={styles.workflowSection}>
                  {submitErrors[ts.vibe_timesheetid] && (
                    <MessageBar intent="error">
                      <MessageBarBody>{submitErrors[ts.vibe_timesheetid]}</MessageBarBody>
                    </MessageBar>
                  )}

                  {noteErrors[ts.vibe_timesheetid] && (
                    <MessageBar intent="error">
                      <MessageBarBody>{noteErrors[ts.vibe_timesheetid]}</MessageBarBody>
                    </MessageBar>
                  )}

                  {status === REJECTED_STATUS && (
                    <MessageBar intent="error">
                      <MessageBarBody>
                        Rejected: {ts.vibe_notes?.trim() ? ts.vibe_notes : 'No rejection notes provided.'}
                      </MessageBarBody>
                    </MessageBar>
                  )}

                  {isDraft && (
                    <div className={`${styles.guidance} ${guidanceClassNames[guidance.tone]}`}>
                      {guidance.message}
                    </div>
                  )}

                  {isSubmitted && (
                    <div className={styles.statusRow}>
                      <Text className={styles.pendingLabel}>Pending approval</Text>
                    </div>
                  )}

                  {isApproved && (
                    <div className={styles.statusRow}>
                      <span className={styles.approvedIcon}><CheckmarkCircleRegular /></span>
                      <Text className={styles.approvedLabel}>Approved</Text>
                    </div>
                  )}

                  {isDraft ? (
                    <>
                      <div className={styles.notesSection}>
                        <Text className={styles.notesLabel}>Notes</Text>
                        <Textarea
                          value={noteValue}
                          resize="vertical"
                          placeholder="Add notes before submitting"
                          onChange={(_, data) => {
                            setNoteDrafts((current) => ({
                              ...current,
                              [ts.vibe_timesheetid]: data.value,
                            }));
                          }}
                        />
                      </div>

                      <div className={styles.actionRow}>
                        <Button
                          appearance="secondary"
                          onClick={() => handleSaveNotes(ts.vibe_timesheetid)}
                          disabled={savingNoteIds[ts.vibe_timesheetid] || !hasNoteChanges}
                        >
                          Save notes
                        </Button>
                        {savingNoteIds[ts.vibe_timesheetid] && (
                          <span className={styles.spinnerInline}>
                            <Spinner size="tiny" label="Saving notes..." />
                          </span>
                        )}
                        <Button
                          appearance="primary"
                          onClick={() => handleSubmit(ts.vibe_timesheetid, total)}
                          disabled={submittingIds[ts.vibe_timesheetid]}
                        >
                          Submit
                        </Button>
                        {submittingIds[ts.vibe_timesheetid] && (
                          <span className={styles.spinnerInline}>
                            <Spinner size="tiny" label="Submitting..." />
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className={styles.notesReadOnly}>
                      <Text className={styles.notesLabel}>Notes</Text>
                      {ts.vibe_notes?.trim() ? (
                        <Text>{ts.vibe_notes}</Text>
                      ) : (
                        <Text className={styles.notesPlaceholder}>No notes provided.</Text>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </AccordionPanel>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
