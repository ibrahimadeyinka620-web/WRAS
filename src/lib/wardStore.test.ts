import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WARDNOTE_STORAGE_KEY,
  approveAndSaveDraft,
  createInitialWardState,
  discardPendingDraft,
  filterActivityLog,
  isMeaningfulValue,
  loadWardState,
  recordDraftEdit,
  resetWardState,
  saveWardState,
  setPendingDraft,
  undoApprovalTransaction,
  type StorageLike,
} from './wardStore';
import type { StructuredNoteDraft } from '../types/patient';

function makeMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeDraft(overrides: Partial<StructuredNoteDraft> = {}): StructuredNoteDraft {
  return {
    id: 'draft-test-1',
    patientId: 'musa-bello',
    patientName: 'Musa Bello',
    bed: 'Bed 1',
    observations: 'Dressing requires recheck.',
    symptomsOrReportedChanges: 'Pain down from 7 to 4.',
    measurements: 'Pain score 4/10',
    followUpTasks: 'Recheck dressing',
    timeReferences: 'Tomorrow morning',
    uncertainties: 'Patient-reported score only.',
    originalSpokenNote: 'Pain is down from 7 to 4, recheck dressing tomorrow morning.',
    createdAt: '08:45 AM',
    status: 'PENDING REVIEW — NOT SAVED',
    ...overrides,
  };
}

test('isMeaningfulValue rejects empty, placeholder, and uncertain values', () => {
  assert.equal(isMeaningfulValue(''), false);
  assert.equal(isMeaningfulValue('   '), false);
  assert.equal(isMeaningfulValue(null), false);
  assert.equal(isMeaningfulValue('Not recorded.'), false);
  assert.equal(isMeaningfulValue('None specified'), false);
  assert.equal(isMeaningfulValue('None recorded'), false);
  assert.equal(isMeaningfulValue('uncertain weight'), false);
  assert.equal(isMeaningfulValue('unknown'), false);
  assert.equal(isMeaningfulValue('68 kg'), true);
  assert.equal(isMeaningfulValue('Paracetamol 500mg'), true);
});

test('Pending draft does NOT alter saved patient record', () => {
  const initial = createInitialWardState();
  const originalMusa = initial.patients.find((p) => p.id === 'musa-bello')!;
  const afterDraft = setPendingDraft(initial, 'musa-bello', makeDraft());

  const musaAfter = afterDraft.patients.find((p) => p.id === 'musa-bello')!;
  assert.equal(musaAfter.latestNote, originalMusa.latestNote);
  assert.equal(musaAfter.savedNotes?.length, 0);
  assert.equal(
    afterDraft.draftsByPatientId['musa-bello']?.status,
    'PENDING REVIEW — NOT SAVED'
  );
});

test('Edit preserves original spoken note, marks reviewed, logs Note edited, and stays unsaved', () => {
  const s1 = setPendingDraft(createInitialWardState(), 'musa-bello', makeDraft());
  const originalNote = s1.draftsByPatientId['musa-bello']!.originalSpokenNote;
  const s2 = recordDraftEdit(
    s1,
    'musa-bello',
    {
      observations: 'Dressing clean, schedule recheck.',
      symptomsOrReportedChanges: 'Pain down from 7 to 3.',
      measurements: 'Pain score 3/10',
      followUpTasks: 'Recheck dressing',
      timeReferences: 'Tomorrow morning',
      uncertainties: 'Patient-reported score only.',
    },
    new Date('2026-12-19T08:50:00Z')
  );

  const edited = s2.draftsByPatientId['musa-bello']!;
  assert.equal(edited.status, 'PENDING REVIEW — NOT SAVED');
  assert.equal(edited.reviewed, true);
  assert.equal(edited.originalSpokenNote, originalNote);
  assert.equal(edited.symptomsOrReportedChanges, 'Pain down from 7 to 3.');

  // Record must still be unchanged!
  const musa = s2.patients.find((p) => p.id === 'musa-bello')!;
  assert.equal(musa.latestNote, 'Patient reports reduced pain.');
  assert.equal(s2.activityLog[0].actionType, 'Note edited');
  assert.ok(s2.activityLog[0].previousValue);
  assert.ok(s2.activityLog[0].newValue);
});

test('Approve & Save updates patient record, preserves history, logs approval, and does not overwrite metrics with empty/uncertain values', () => {
  let state = setPendingDraft(createInitialWardState(), 'musa-bello', makeDraft());
  state = approveAndSaveDraft(
    state,
    'musa-bello',
    {
      weight: 'uncertain', // MUST be ignored
      currentMedication: '   ', // MUST be ignored
      nextCheckup: 'December 21, 2026', // Explicit valid update
    },
    new Date('2026-12-19T09:00:00Z')
  );

  const musa = state.patients.find((p) => p.id === 'musa-bello')!;
  assert.equal(musa.weight, '68 kg'); // preserved
  assert.equal(musa.currentMedication, null); // preserved
  assert.equal(musa.nextCheckup, 'December 21, 2026'); // explicitly approved
  assert.ok(musa.latestNote.includes('Pain down from 7 to 4'));
  assert.equal(musa.savedNotes?.length, 1);
  assert.ok(musa.latestApprovedAt);

  const approvedDraft = state.draftsByPatientId['musa-bello']!;
  assert.equal(approvedDraft.status, 'APPROVED AND SAVED');
  assert.ok(approvedDraft.approvedAt);
  assert.ok(approvedDraft.transactionId);

  const latestLog = state.activityLog[0];
  assert.equal(latestLog.actionType, 'Note approved and saved');
  assert.equal(latestLog.patientId, 'musa-bello');
  assert.equal(latestLog.previousValue, 'Patient reports reduced pain.');
  assert.equal(latestLog.newValue, musa.latestNote);
});

test('Undo restores previous patient record and affected fields without deleting unrelated history', () => {
  let state = setPendingDraft(createInitialWardState(), 'musa-bello', makeDraft());
  const originalActivitiesCount = state.patients.find((p) => p.id === 'musa-bello')!.activities.length;

  state = approveAndSaveDraft(
    state,
    'musa-bello',
    { weight: '67 kg', nextCheckup: 'December 22, 2026' },
    new Date('2026-12-19T09:00:00Z')
  );

  const txnId = state.transactions[0].id;
  // Add an unrelated draft discard for Ada Eze to ensure undo does NOT affect Ada
  state = setPendingDraft(
    state,
    'ada-eze',
    makeDraft({ id: 'draft-ada', patientId: 'ada-eze', patientName: 'Ada Eze', bed: 'Bed 2' })
  );
  state = discardPendingDraft(state, 'ada-eze', new Date('2026-12-19T09:05:00Z'));

  state = undoApprovalTransaction(state, txnId, new Date('2026-12-19T09:10:00Z'));

  const musa = state.patients.find((p) => p.id === 'musa-bello')!;
  assert.equal(musa.latestNote, 'Patient reports reduced pain.');
  assert.equal(musa.lastUpdated, 'December 18, 2026');
  assert.equal(musa.weight, '68 kg');
  assert.equal(musa.nextCheckup, 'December 20, 2026');
  assert.equal(musa.savedNotes?.length, 0);
  assert.equal(musa.activities.length, originalActivitiesCount);

  assert.equal(state.draftsByPatientId['musa-bello']?.status, 'UNDONE');
  assert.equal(state.activityLog[0].actionType, 'Note undone');
  assert.ok(state.activityLog.some((e) => e.actionType === 'Draft discarded' && e.patientId === 'ada-eze'));
});

test('Discarding a draft leaves patient record untouched and logs Draft discarded', () => {
  let state = setPendingDraft(
    createInitialWardState(),
    'ada-eze',
    makeDraft({ id: 'draft-ada', patientId: 'ada-eze', patientName: 'Ada Eze', bed: 'Bed 2' })
  );
  state = discardPendingDraft(state, 'ada-eze', new Date('2026-12-19T09:15:00Z'));

  const ada = state.patients.find((p) => p.id === 'ada-eze')!;
  assert.equal(ada.latestNote, 'Patient is awaiting a routine review.');
  assert.equal(ada.weight, null);
  assert.equal(state.draftsByPatientId['ada-eze'], null);
  assert.equal(state.activityLog[0].actionType, 'Draft discarded');
  assert.equal(state.activityLog[0].patientId, 'ada-eze');
});

test('Persistence saves/loads state and recovers gracefully from corrupted or unavailable storage', () => {
  const storage = makeMemoryStorage();
  let state = setPendingDraft(createInitialWardState(), 'musa-bello', makeDraft());
  state = approveAndSaveDraft(state, 'musa-bello', {}, new Date('2026-12-19T09:00:00Z'));

  assert.equal(saveWardState(storage, state), true);
  const loaded = loadWardState(storage);
  const musa = loaded.patients.find((p) => p.id === 'musa-bello')!;
  assert.equal(musa.savedNotes?.length, 1);
  assert.equal(loaded.transactions.length, 1);

  // Corrupted JSON
  storage.store.set(WARDNOTE_STORAGE_KEY, '{not valid json');
  const recoveredFromCorrupt = loadWardState(storage);
  assert.equal(recoveredFromCorrupt.patients.length, 3);
  assert.equal(recoveredFromCorrupt.patients[0].latestNote, 'Patient reports reduced pain.');

  // Unavailable storage
  const recoveredFromNull = loadWardState(null);
  assert.equal(recoveredFromNull.patients.length, 3);
  assert.equal(saveWardState(null, state), false);
});

test('Activity log filtering works newest-first by patient, actionType, and search query', () => {
  let state = setPendingDraft(createInitialWardState(), 'musa-bello', makeDraft());
  state = approveAndSaveDraft(state, 'musa-bello', {}, new Date('2026-12-19T09:00:00Z'));
  state = setPendingDraft(
    state,
    'ada-eze',
    makeDraft({ id: 'draft-ada', patientId: 'ada-eze', patientName: 'Ada Eze', bed: 'Bed 2' })
  );
  state = discardPendingDraft(state, 'ada-eze', new Date('2026-12-19T09:05:00Z'));

  const onlyAda = filterActivityLog(state.activityLog, { patientId: 'ada-eze' });
  assert.ok(onlyAda.every((e) => e.patientId === 'ada-eze'));
  assert.equal(onlyAda[0].actionType, 'Draft discarded');

  const onlyApproved = filterActivityLog(state.activityLog, {
    actionType: 'Note approved and saved',
  });
  assert.equal(onlyApproved.length, 1);
  assert.equal(onlyApproved[0].patientId, 'musa-bello');

  const searchResult = filterActivityLog(state.activityLog, { searchQuery: 'recheck dressing' });
  assert.ok(searchResult.length >= 1);
});

test('Reset Demo clears drafts, approvals, transactions, and custom logs across reloads', () => {
  const storage = makeMemoryStorage();
  let state = setPendingDraft(createInitialWardState(), 'musa-bello', makeDraft());
  state = approveAndSaveDraft(
    state,
    'musa-bello',
    { weight: '69 kg', currentMedication: 'Paracetamol 500mg' },
    new Date('2026-12-19T09:00:00Z')
  );
  state = setPendingDraft(
    state,
    'ada-eze',
    makeDraft({ id: 'draft-ada', patientId: 'ada-eze', patientName: 'Ada Eze', bed: 'Bed 2' })
  );
  saveWardState(storage, state);

  const reset = resetWardState(storage);
  assert.equal(Object.keys(reset.draftsByPatientId).length, 0);
  assert.equal(reset.transactions.length, 0);
  assert.equal(reset.activityLog.length, 7);

  // Confirm reloading from localStorage returns the exact clean fictional records
  const reloaded = loadWardState(storage);
  const musa = reloaded.patients.find((p) => p.id === 'musa-bello')!;
  const ada = reloaded.patients.find((p) => p.id === 'ada-eze')!;
  const tunde = reloaded.patients.find((p) => p.id === 'tunde-balogun')!;

  assert.equal(musa.weight, '68 kg');
  assert.equal(musa.currentMedication, null);
  assert.equal(musa.latestNote, 'Patient reports reduced pain.');
  assert.equal(musa.lastUpdated, 'December 18, 2026');
  assert.equal(musa.savedNotes?.length, 0);
  assert.equal(musa.latestApprovedAt, null);

  assert.equal(ada.weight, null);
  assert.equal(ada.currentMedication, null);
  assert.equal(ada.nextCheckup, null);
  assert.equal(ada.latestNote, 'Patient is awaiting a routine review.');

  assert.equal(tunde.weight, '72 kg');
  assert.equal(tunde.currentMedication, null);
  assert.equal(tunde.nextCheckup, 'December 20, 2026');
  assert.equal(Object.keys(reloaded.draftsByPatientId).length, 0);
  assert.equal(reloaded.transactions.length, 0);
  assert.equal(reloaded.activityLog.length, 7);
});
