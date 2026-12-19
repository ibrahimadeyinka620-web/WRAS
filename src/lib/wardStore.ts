import { FICTIONAL_PATIENTS } from '../data/patients';
import type {
  ActivityActionType,
  ActivityLogEntry,
  ApprovalTransaction,
  ExplicitMetricUpdates,
  Patient,
  PersistedWardState,
  SavedNoteRecord,
  StructuredNoteDraft,
} from '../types/patient';

export const WARDNOTE_STORAGE_KEY = 'wardnote_stage3_state_v1';

const NON_MEANINGFUL_VALUES = new Set([
  '',
  'none',
  'none recorded',
  'none specified',
  'none reported',
  'none reported.',
  'not recorded',
  'not recorded.',
  'not specified',
  'not specified.',
  'n/a',
  'na',
  'unknown',
  'uncertain',
  'null',
  'undefined',
  '-',
]);

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatDisplayDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDisplayTimestamp(date: Date = new Date()): string {
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

/**
 * Checks whether a value contains real clinical content and is safe to save
 * without overwriting existing data with empty, placeholder, or uncertain text.
 */
export function isMeaningfulValue(value: string | null | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase().replace(/[.]+$/, '').trim();
  if (!normalized) return false;
  if (NON_MEANINGFUL_VALUES.has(normalized)) return false;
  if (NON_MEANINGFUL_VALUES.has(`${normalized}.`)) return false;
  if (normalized.startsWith('uncertain') || normalized.startsWith('unknown')) {
    return false;
  }
  return true;
}

/**
 * Produces a concise, readable summary from a reviewed structured draft
 * to show as the patient's latest note after explicit doctor approval.
 */
export function buildApprovedNoteSummary(draft: StructuredNoteDraft): string {
  const parts: string[] = [];

  if (isMeaningfulValue(draft.symptomsOrReportedChanges)) {
    parts.push(draft.symptomsOrReportedChanges.trim().replace(/\.$/, ''));
  }
  if (isMeaningfulValue(draft.observations)) {
    const obs = draft.observations.trim().replace(/\.$/, '');
    if (!parts.some((p) => p.toLowerCase() === obs.toLowerCase())) {
      parts.push(obs);
    }
  }
  if (isMeaningfulValue(draft.followUpTasks)) {
    const follow = draft.followUpTasks.trim().replace(/\.$/, '');
    const timeRef = isMeaningfulValue(draft.timeReferences)
      ? ` (${draft.timeReferences.trim().replace(/\.$/, '')})`
      : '';
    parts.push(`Follow-up: ${follow}${timeRef}`);
  }

  if (parts.length === 0) {
    return draft.originalSpokenNote.trim() || 'Reviewed ward note saved.';
  }

  return `${parts.join('. ')}.`;
}

function seedActivityLog(patients: Patient[]): ActivityLogEntry[] {
  const entries: ActivityLogEntry[] = [];
  let offsetMinutes = 0;

  // Assign deterministic descending ISO timestamps matching the seed dates
  for (const patient of patients) {
    for (const act of patient.activities) {
      const parsedDate = parseSeedTimestamp(act.timestamp, offsetMinutes);
      offsetMinutes += 1;
      entries.push({
        id: act.id,
        patientId: patient.id,
        patientName: patient.name,
        bed: patient.bed,
        actionType: act.category,
        description: act.description,
        timestamp: act.timestamp,
        createdAtIso: parsedDate.toISOString(),
      });
    }
  }

  return entries.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

function parseSeedTimestamp(ts: string, fallbackOffset: number): Date {
  // e.g. "Dec 18, 2026 · 08:30 AM"
  const cleaned = ts.replace('·', '');
  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed);
  }
  return new Date(Date.UTC(2026, 11, 17, 12, 0) - fallbackOffset * 60_000);
}

export function createInitialWardState(): PersistedWardState {
  const patients: Patient[] = FICTIONAL_PATIENTS.map((p) => ({
    ...p,
    activities: p.activities.map((a) => ({ ...a })),
    savedNotes: [],
    latestApprovedAt: null,
  }));

  return {
    version: 1,
    patients,
    draftsByPatientId: {},
    activityLog: seedActivityLog(patients),
    transactions: [],
  };
}

function isValidPatientArray(value: unknown): value is Patient[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every(
    (p) =>
      p &&
      typeof p === 'object' &&
      typeof (p as Patient).id === 'string' &&
      typeof (p as Patient).name === 'string' &&
      typeof (p as Patient).bed === 'string' &&
      typeof (p as Patient).latestNote === 'string' &&
      Array.isArray((p as Patient).activities)
  );
}

/**
 * Loads persisted ward state safely from localStorage (or compatible storage).
 * Falls back cleanly to initial demo state if storage is unavailable or corrupted.
 */
export function loadWardState(storage?: StorageLike | null): PersistedWardState {
  if (!storage) {
    return createInitialWardState();
  }

  try {
    const raw = storage.getItem(WARDNOTE_STORAGE_KEY);
    if (!raw) {
      return createInitialWardState();
    }

    const parsed = JSON.parse(raw) as Partial<PersistedWardState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      !isValidPatientArray(parsed.patients) ||
      !Array.isArray(parsed.activityLog) ||
      !Array.isArray(parsed.transactions)
    ) {
      return createInitialWardState();
    }

    const normalizedPatients = parsed.patients.map((p) => ({
      ...p,
      savedNotes: Array.isArray(p.savedNotes) ? p.savedNotes : [],
      latestApprovedAt: p.latestApprovedAt ?? null,
    }));

    const drafts =
      parsed.draftsByPatientId && typeof parsed.draftsByPatientId === 'object'
        ? parsed.draftsByPatientId
        : {};

    return {
      version: 1,
      patients: normalizedPatients,
      draftsByPatientId: drafts,
      activityLog: parsed.activityLog,
      transactions: parsed.transactions,
    };
  } catch {
    return createInitialWardState();
  }
}

/**
 * Saves ward state safely. Never throws if storage quota is full or disabled.
 */
export function saveWardState(
  storage: StorageLike | null | undefined,
  state: PersistedWardState
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(WARDNOTE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Restores the original fictional demo dataset, clears drafts, approvals,
 * transactions, and demo-created activity entries, and resets persisted storage.
 */
export function resetWardState(
  storage?: StorageLike | null
): PersistedWardState {
  const freshState = createInitialWardState();
  if (storage) {
    try {
      if (typeof storage.removeItem === 'function') {
        storage.removeItem(WARDNOTE_STORAGE_KEY);
      }
      storage.setItem(WARDNOTE_STORAGE_KEY, JSON.stringify(freshState));
    } catch {
      // Ignore storage errors gracefully while returning clean in-memory state
    }
  }
  return freshState;
}

/**
 * Stores a newly created AI-structured pending draft without touching patient records.
 */
export function setPendingDraft(
  state: PersistedWardState,
  patientId: string,
  draft: StructuredNoteDraft
): PersistedWardState {
  return {
    ...state,
    draftsByPatientId: {
      ...state.draftsByPatientId,
      [patientId]: {
        ...draft,
        status: 'PENDING REVIEW — NOT SAVED',
        reviewed: false,
      },
    },
  };
}

/**
 * Updates a pending draft after doctor inline editing, preserves originalSpokenNote,
 * marks it reviewed, keeps status PENDING REVIEW — NOT SAVED, and logs "Note edited".
 */
export function recordDraftEdit(
  state: PersistedWardState,
  patientId: string,
  updatedFields: Pick<
    StructuredNoteDraft,
    | 'observations'
    | 'symptomsOrReportedChanges'
    | 'measurements'
    | 'followUpTasks'
    | 'timeReferences'
    | 'uncertainties'
  >,
  now: Date = new Date()
): PersistedWardState {
  const existingDraft = state.draftsByPatientId[patientId];
  const patient = state.patients.find((p) => p.id === patientId);
  if (!existingDraft || !patient) return state;

  const previousSummary = buildApprovedNoteSummary(existingDraft);
  const editedTimestamp = formatDisplayTimestamp(now);

  const nextDraft: StructuredNoteDraft = {
    ...existingDraft,
    observations: updatedFields.observations.trim() || existingDraft.observations,
    symptomsOrReportedChanges:
      updatedFields.symptomsOrReportedChanges.trim() ||
      existingDraft.symptomsOrReportedChanges,
    measurements: updatedFields.measurements.trim() || existingDraft.measurements,
    followUpTasks:
      updatedFields.followUpTasks.trim() || existingDraft.followUpTasks,
    timeReferences:
      updatedFields.timeReferences.trim() || existingDraft.timeReferences,
    uncertainties:
      updatedFields.uncertainties.trim() || existingDraft.uncertainties,
    // Always preserve exact original spoken note & pending status
    originalSpokenNote: existingDraft.originalSpokenNote,
    status: 'PENDING REVIEW — NOT SAVED',
    reviewed: true,
    editedAt: editedTimestamp,
  };

  const newSummary = buildApprovedNoteSummary(nextDraft);

  const logEntry: ActivityLogEntry = {
    id: createId('log-edit'),
    patientId: patient.id,
    patientName: patient.name,
    bed: patient.bed,
    actionType: 'Note edited',
    description: `Doctor edited pending structured draft for ${patient.name}. Explicit approval is still required before saving.`,
    timestamp: editedTimestamp,
    createdAtIso: now.toISOString(),
    previousValue: previousSummary,
    newValue: newSummary,
  };

  return {
    ...state,
    draftsByPatientId: {
      ...state.draftsByPatientId,
      [patientId]: nextDraft,
    },
    activityLog: [logEntry, ...state.activityLog],
  };
}

/**
 * Discards a pending draft without modifying the patient record and records the action.
 */
export function discardPendingDraft(
  state: PersistedWardState,
  patientId: string,
  now: Date = new Date()
): PersistedWardState {
  const existingDraft = state.draftsByPatientId[patientId];
  const patient = state.patients.find((p) => p.id === patientId);
  if (!existingDraft || !patient) return state;

  const timestamp = formatDisplayTimestamp(now);
  const logEntry: ActivityLogEntry = {
    id: createId('log-discard'),
    patientId: patient.id,
    patientName: patient.name,
    bed: patient.bed,
    actionType: 'Draft discarded',
    description: `Pending draft skipped and discarded. Saved record for ${patient.name} was not modified.`,
    timestamp,
    createdAtIso: now.toISOString(),
    previousValue: `Draft: ${buildApprovedNoteSummary(existingDraft)}`,
    newValue: 'Discarded (no chart changes)',
  };

  return {
    ...state,
    draftsByPatientId: {
      ...state.draftsByPatientId,
      [patientId]: null,
    },
    activityLog: [logEntry, ...state.activityLog],
  };
}

/**
 * Explicitly approves and saves a pending draft to the patient's record.
 * Never overwrites existing metrics with empty or uncertain values.
 * Only updates weight/medication/nextCheckup when explicitly passed and meaningful.
 */
export function approveAndSaveDraft(
  state: PersistedWardState,
  patientId: string,
  approvedMetrics: ExplicitMetricUpdates = {},
  now: Date = new Date()
): PersistedWardState {
  const draft = state.draftsByPatientId[patientId];
  const patientIndex = state.patients.findIndex((p) => p.id === patientId);
  if (!draft || patientIndex === -1) return state;
  if (draft.status !== 'PENDING REVIEW — NOT SAVED') return state;

  const patient = state.patients[patientIndex];
  const approvedAt = formatDisplayTimestamp(now);
  const approvedDate = formatDisplayDate(now);
  const approvedAtIso = now.toISOString();
  const transactionId = createId('txn');
  const noteId = createId('note');
  const summary = buildApprovedNoteSummary(draft);

  // Filter explicit metric updates so empty/uncertain values never overwrite saved data
  const appliedMetricUpdates: ExplicitMetricUpdates = {};
  if (isMeaningfulValue(approvedMetrics.weight)) {
    appliedMetricUpdates.weight = approvedMetrics.weight!.trim();
  }
  if (isMeaningfulValue(approvedMetrics.currentMedication)) {
    appliedMetricUpdates.currentMedication =
      approvedMetrics.currentMedication!.trim();
  }
  if (isMeaningfulValue(approvedMetrics.nextCheckup)) {
    appliedMetricUpdates.nextCheckup = approvedMetrics.nextCheckup!.trim();
  }

  const transaction: ApprovalTransaction = {
    id: transactionId,
    patientId: patient.id,
    patientName: patient.name,
    bed: patient.bed,
    noteId,
    draftId: draft.id,
    approvedAt,
    approvedAtIso,
    previousLatestNote: patient.latestNote,
    previousLastUpdated: patient.lastUpdated,
    previousLatestApprovedAt: patient.latestApprovedAt ?? null,
    previousWeight: patient.weight,
    previousCurrentMedication: patient.currentMedication,
    previousNextCheckup: patient.nextCheckup,
    newLatestNote: summary,
    newLastUpdated: approvedDate,
    appliedMetricUpdates,
    undone: false,
  };

  const savedNote: SavedNoteRecord = {
    id: noteId,
    transactionId,
    patientId: patient.id,
    summary,
    observations: draft.observations,
    symptomsOrReportedChanges: draft.symptomsOrReportedChanges,
    measurements: draft.measurements,
    followUpTasks: draft.followUpTasks,
    timeReferences: draft.timeReferences,
    uncertainties: draft.uncertainties,
    originalSpokenNote: draft.originalSpokenNote,
    draftCreatedAt: draft.createdAt,
    approvedAt,
    approvedAtIso,
    appliedMetricUpdates:
      Object.keys(appliedMetricUpdates).length > 0
        ? appliedMetricUpdates
        : undefined,
  };

  const updatedPatient: Patient = {
    ...patient,
    latestNote: summary,
    lastUpdated: approvedDate,
    latestApprovedAt: approvedAt,
    weight: appliedMetricUpdates.weight ?? patient.weight,
    currentMedication:
      appliedMetricUpdates.currentMedication ?? patient.currentMedication,
    nextCheckup: appliedMetricUpdates.nextCheckup ?? patient.nextCheckup,
    savedNotes: [savedNote, ...(patient.savedNotes ?? [])],
    activities: [
      {
        id: noteId,
        timestamp: approvedAt,
        category: 'Observation',
        description: `Approved & saved ward note: ${summary}`,
      },
      ...patient.activities,
    ],
  };

  const nextPatients = [...state.patients];
  nextPatients[patientIndex] = updatedPatient;

  const approvedDraft: StructuredNoteDraft = {
    ...draft,
    status: 'APPROVED AND SAVED',
    reviewed: true,
    approvedAt,
    transactionId,
  };

  const metricDiffs: string[] = [];
  if (appliedMetricUpdates.weight) {
    metricDiffs.push(`Weight: ${appliedMetricUpdates.weight}`);
  }
  if (appliedMetricUpdates.currentMedication) {
    metricDiffs.push(`Medication: ${appliedMetricUpdates.currentMedication}`);
  }
  if (appliedMetricUpdates.nextCheckup) {
    metricDiffs.push(`Next checkup: ${appliedMetricUpdates.nextCheckup}`);
  }

  const descriptionSuffix =
    metricDiffs.length > 0
      ? ` Updated fields: ${metricDiffs.join(', ')}.`
      : '';

  const logEntry: ActivityLogEntry = {
    id: createId('log-approve'),
    patientId: patient.id,
    patientName: patient.name,
    bed: patient.bed,
    actionType: 'Note approved and saved',
    description: `Doctor approved and saved structured note to ${patient.name}’s record.${descriptionSuffix}`,
    timestamp: approvedAt,
    createdAtIso: approvedAtIso,
    previousValue: patient.latestNote,
    newValue: summary,
    transactionId,
    undone: false,
  };

  return {
    ...state,
    patients: nextPatients,
    draftsByPatientId: {
      ...state.draftsByPatientId,
      [patientId]: approvedDraft,
    },
    activityLog: [logEntry, ...state.activityLog],
    transactions: [transaction, ...state.transactions],
  };
}

/**
 * Reverses a specific approved note transaction without deleting unrelated records
 * or earlier patient history. Logs the undo action in the activity log.
 */
export function undoApprovalTransaction(
  state: PersistedWardState,
  transactionId: string,
  now: Date = new Date()
): PersistedWardState {
  const txnIndex = state.transactions.findIndex((t) => t.id === transactionId);
  if (txnIndex === -1) return state;

  const txn = state.transactions[txnIndex];
  if (txn.undone) return state;

  const patientIndex = state.patients.findIndex((p) => p.id === txn.patientId);
  if (patientIndex === -1) return state;

  const patient = state.patients[patientIndex];
  const undoneAt = formatDisplayTimestamp(now);
  const undoneAtIso = now.toISOString();

  // Remove only the specific approved note from savedNotes & patient.activities
  const remainingSavedNotes = (patient.savedNotes ?? []).filter(
    (n) => n.transactionId !== transactionId
  );
  const remainingActivities = patient.activities.filter(
    (a) => a.id !== txn.noteId
  );

  // Restore latestNote & lastUpdated only if this transaction is still the latest
  const isLatestNote = patient.latestNote === txn.newLatestNote;
  const restoredLatestNote = isLatestNote
    ? txn.previousLatestNote
    : patient.latestNote;
  const restoredLastUpdated = isLatestNote
    ? txn.previousLastUpdated
    : patient.lastUpdated;
  const restoredLatestApprovedAt = isLatestNote
    ? remainingSavedNotes[0]?.approvedAt ?? txn.previousLatestApprovedAt
    : patient.latestApprovedAt ?? null;

  // Restore explicitly updated fields only if they still hold this transaction's value
  const restoredWeight =
    txn.appliedMetricUpdates.weight &&
    patient.weight === txn.appliedMetricUpdates.weight
      ? txn.previousWeight
      : patient.weight;

  const restoredMedication =
    txn.appliedMetricUpdates.currentMedication &&
    patient.currentMedication === txn.appliedMetricUpdates.currentMedication
      ? txn.previousCurrentMedication
      : patient.currentMedication;

  const restoredCheckup =
    txn.appliedMetricUpdates.nextCheckup &&
    patient.nextCheckup === txn.appliedMetricUpdates.nextCheckup
      ? txn.previousNextCheckup
      : patient.nextCheckup;

  const updatedPatient: Patient = {
    ...patient,
    latestNote: restoredLatestNote,
    lastUpdated: restoredLastUpdated,
    latestApprovedAt: restoredLatestApprovedAt,
    weight: restoredWeight,
    currentMedication: restoredMedication,
    nextCheckup: restoredCheckup,
    savedNotes: remainingSavedNotes,
    activities: remainingActivities,
  };

  const nextPatients = [...state.patients];
  nextPatients[patientIndex] = updatedPatient;

  const nextTransactions = [...state.transactions];
  nextTransactions[txnIndex] = {
    ...txn,
    undone: true,
    undoneAt,
  };

  // Mark the active draft as UNDONE if it belongs to this transaction
  const currentDraft = state.draftsByPatientId[txn.patientId];
  const nextDrafts = { ...state.draftsByPatientId };
  if (currentDraft && currentDraft.transactionId === transactionId) {
    nextDrafts[txn.patientId] = {
      ...currentDraft,
      status: 'UNDONE',
    };
  }

  // Mark the original approval log entry as undone while preserving audit history
  const nextActivityLog = state.activityLog.map((entry) =>
    entry.transactionId === transactionId &&
    entry.actionType === 'Note approved and saved'
      ? { ...entry, undone: true }
      : entry
  );

  const undoLogEntry: ActivityLogEntry = {
    id: createId('log-undo'),
    patientId: patient.id,
    patientName: patient.name,
    bed: patient.bed,
    actionType: 'Note undone',
    description: `Undid approved ward note for ${patient.name}. Previous saved note and affected fields were restored.`,
    timestamp: undoneAt,
    createdAtIso: undoneAtIso,
    previousValue: txn.newLatestNote,
    newValue: txn.previousLatestNote,
    transactionId,
  };

  return {
    ...state,
    patients: nextPatients,
    draftsByPatientId: nextDrafts,
    activityLog: [undoLogEntry, ...nextActivityLog],
    transactions: nextTransactions,
  };
}

/**
 * Returns the most recent non-undone approval transaction for a patient, if any.
 */
export function getLatestActiveTransaction(
  state: PersistedWardState,
  patientId: string
): ApprovalTransaction | null {
  return (
    state.transactions.find((t) => t.patientId === patientId && !t.undone) ??
    null
  );
}

/**
 * Filters activity log entries newest-first by patient, action type, and text query.
 */
export function filterActivityLog(
  entries: ActivityLogEntry[],
  options: {
    patientId?: string;
    actionType?: ActivityActionType | 'ALL';
    searchQuery?: string;
  } = {}
): ActivityLogEntry[] {
  const { patientId = 'ALL', actionType = 'ALL', searchQuery = '' } = options;
  const query = searchQuery.trim().toLowerCase();

  return entries
    .filter((entry) => {
      if (patientId !== 'ALL' && entry.patientId !== patientId) return false;
      if (actionType !== 'ALL' && entry.actionType !== actionType) return false;
      if (query) {
        const haystack = [
          entry.id,
          entry.patientName,
          entry.bed,
          entry.actionType,
          entry.description,
          entry.previousValue ?? '',
          entry.newValue ?? '',
          entry.timestamp,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      }
      return true;
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}
