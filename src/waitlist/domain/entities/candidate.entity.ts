import { WaitlistEntry } from './waitlist-entry';

export interface Candidate extends WaitlistEntry {
  position: number;
  reason: string;
}

export interface Skipped {
  patientId: string;
  priority: string;
  entryDate: string;
  reason: string;
}
