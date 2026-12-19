export interface PatientActivity {
  id: string;
  timestamp: string;
  description: string;
  category: 'Observation' | 'Admission' | 'Review' | 'Vitals';
}

export type ActivityActionType =
  | 'Note approved and saved'
  | 'Note edited'
  | 'Draft discarded'
  | 'Note undone'
  | 'Observation'
  | 'Admission'
  | 'Review'
  | 'Vitals';

export interface ActivityLogEntry {
  id: string;
  patientId: string;
  patientName: string;
  bed: string;
  actionType: ActivityActionType;
  description: string;
  timestamp: string;
  createdAtIso: string;
  previousValue?: string | null;
  newValue?: string | null;
  transactionId?: string;
  undone?: boolean;
}

export interface ExplicitMetricUpdates {
  weight?: string | null;
  currentMedication?: string | null;
  nextCheckup?: string | null;
}

export interface SavedNoteRecord {
  id: string;
  transactionId: string;
  patientId: string;
  summary: string;
  observations: string;
  symptomsOrReportedChanges: string;
  measurements: string;
  followUpTasks: string;
  timeReferences: string;
  uncertainties: string;
  originalSpokenNote: string;
  draftCreatedAt: string;
  approvedAt: string;
  approvedAtIso: string;
  appliedMetricUpdates?: ExplicitMetricUpdates;
}

export interface ApprovalTransaction {
  id: string;
  patientId: string;
  patientName: string;
  bed: string;
  noteId: string;
  draftId: string;
  approvedAt: string;
  approvedAtIso: string;
  previousLatestNote: string;
  previousLastUpdated: string;
  previousLatestApprovedAt: string | null;
  previousWeight: string | null;
  previousCurrentMedication: string | null;
  previousNextCheckup: string | null;
  newLatestNote: string;
  newLastUpdated: string;
  appliedMetricUpdates: ExplicitMetricUpdates;
  undone: boolean;
  undoneAt?: string;
}

export interface Patient {
  id: string;
  name: string;
  bed: string;
  admissionReason: string;
  weight: string | null; // e.g. "68 kg" or null for "Not recorded."
  lastUpdated: string;
  latestNote: string;
  currentMedication: string | null; // null for "Not recorded."
  nextCheckup: string | null; // null for "Not recorded."
  activities: PatientActivity[];
  savedNotes?: SavedNoteRecord[];
  latestApprovedAt?: string | null;
}

export type DraftStatus =
  | 'PENDING REVIEW — NOT SAVED'
  | 'APPROVED AND SAVED'
  | 'DISCARDED DRAFT'
  | 'UNDONE';

export interface StructuredNoteDraft {
  id: string;
  patientId: string;
  patientName: string;
  bed: string;
  observations: string;
  symptomsOrReportedChanges: string;
  measurements: string;
  followUpTasks: string;
  timeReferences: string;
  uncertainties: string;
  originalSpokenNote: string;
  createdAt: string;
  status: DraftStatus;
  reviewed?: boolean;
  editedAt?: string;
  approvedAt?: string;
  transactionId?: string;
}

export interface PersistedWardState {
  version: 1;
  patients: Patient[];
  draftsByPatientId: Record<string, StructuredNoteDraft | null>;
  activityLog: ActivityLogEntry[];
  transactions: ApprovalTransaction[];
}

export type ActiveScreen = 'dashboard' | 'records' | 'pending' | 'activity';
