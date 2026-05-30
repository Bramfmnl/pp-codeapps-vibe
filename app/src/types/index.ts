export type { Vibe_timeentries as TimeEntry } from '../generated/models/Vibe_timeentriesModel';
export type { Vibe_timesheets as Timesheet } from '../generated/models/Vibe_timesheetsModel';

export interface LookupOption {
  id: string;
  name: string;
  approverId?: string;
}

export const ENTRY_TYPE = {
  ACCOUNT: 100000000 as const,
  CONTACT: 100000001 as const,
};
