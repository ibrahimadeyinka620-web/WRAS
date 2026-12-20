import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { SafetyBanner } from './components/SafetyBanner';
import { NavigationHeader } from './components/NavigationHeader';
import { LandingPage } from './components/LandingPage';
import { WardNoteLogo } from './components/WardNoteLogo';
import { DashboardView } from './components/DashboardView';
import { PatientRecordsView } from './components/PatientRecordsView';
import { PendingApprovalView } from './components/PendingApprovalView';
import { ActivityLogView } from './components/ActivityLogView';
import { PatientDetailView } from './components/PatientDetailView';
import {
  approveAndSaveDraft,
  discardPendingDraft,
  getLatestActiveTransaction,
  loadWardState,
  recordDraftEdit,
  resetWardState,
  saveWardState,
  setPendingDraft,
  undoApprovalTransaction,
} from './lib/wardStore';
import type {
  ActiveScreen,
  ExplicitMetricUpdates,
  PersistedWardState,
  StructuredNoteDraft,
} from './types/patient';

function getBrowserStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function shouldSkipLanding(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [showLanding, setShowLanding] = useState<boolean>(() => !shouldSkipLanding());
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);
  const [wardState, setWardState] = useState<PersistedWardState>(() =>
    loadWardState(getBrowserStorage())
  );

  // Persist approved notes, pending drafts, transactions, and activity log
  useEffect(() => {
    saveWardState(getBrowserStorage(), wardState);
  }, [wardState]);

  const selectedPatient = selectedPatientId
    ? wardState.patients.find((p) => p.id === selectedPatientId) ?? null
    : null;

  const pendingDraftCount = useMemo(
    () =>
      wardState.patients.filter(
        (p) =>
          wardState.draftsByPatientId[p.id]?.status ===
          'PENDING REVIEW — NOT SAVED'
      ).length,
    [wardState.patients, wardState.draftsByPatientId]
  );

  const activityCountsByPatientId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of wardState.activityLog) {
      counts[entry.patientId] = (counts[entry.patientId] ?? 0) + 1;
    }
    return counts;
  }, [wardState.activityLog]);

  const selectedPatientActivity = useMemo(() => {
    if (!selectedPatient) return [];
    return wardState.activityLog
      .filter((entry) => entry.patientId === selectedPatient.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [selectedPatient, wardState.activityLog]);

  const selectedLatestActiveTxn = selectedPatient
    ? getLatestActiveTransaction(wardState, selectedPatient.id)
    : null;

  function handleSelectPatient(patientId: string) {
    setResetSuccessMessage(null);
    setSelectedPatientId(patientId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBackToDashboard() {
    setSelectedPatientId(null);
    setActiveScreen('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigate(screen: ActiveScreen) {
    setResetSuccessMessage(null);
    setActiveScreen(screen);
    setSelectedPatientId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDraftCreated(patientId: string, draft: StructuredNoteDraft) {
    setResetSuccessMessage(null);
    setWardState((prev) => setPendingDraft(prev, patientId, draft));
  }

  function handleSaveDraftEdit(
    patientId: string,
    updatedFields: Pick<
      StructuredNoteDraft,
      | 'observations'
      | 'symptomsOrReportedChanges'
      | 'measurements'
      | 'followUpTasks'
      | 'timeReferences'
      | 'uncertainties'
    >
  ) {
    setWardState((prev) => recordDraftEdit(prev, patientId, updatedFields));
  }

  function handleApproveDraft(
    patientId: string,
    approvedMetrics: ExplicitMetricUpdates
  ) {
    setResetSuccessMessage(null);
    setWardState((prev) => approveAndSaveDraft(prev, patientId, approvedMetrics));
  }

  function handleDiscardDraft(patientId: string) {
    setWardState((prev) => discardPendingDraft(prev, patientId));
  }

  function handleClearDraftPreview(patientId: string) {
    setWardState((prev) => ({
      ...prev,
      draftsByPatientId: {
        ...prev.draftsByPatientId,
        [patientId]: null,
      },
    }));
  }

  function handleUndoTransaction(transactionId: string) {
    setWardState((prev) => undoApprovalTransaction(prev, transactionId));
  }

  function handleConfirmResetDemo() {
    const fresh = resetWardState(getBrowserStorage());
    setWardState(fresh);
    setSelectedPatientId(null);
    setActiveScreen('dashboard');
    setShowResetConfirm(false);
    setResetSuccessMessage(
      'Demo data reset. Original fictional patient records, empty drafts, and initial activity log have been restored.'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEnterWorkspace() {
    setShowLanding(false);
    setSelectedPatientId(null);
    setActiveScreen('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleOpenLanding() {
    setShowLanding(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  if (showLanding) {
    return <LandingPage onEnterApp={handleEnterWorkspace} />;
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans">
      {/* Safety Banner at the top of every screen */}
      <SafetyBanner />

      {/* Consistent Navigation Header */}
      <NavigationHeader
        activeScreen={activeScreen}
        pendingCount={pendingDraftCount}
        onNavigate={handleNavigate}
        onRequestResetDemo={() => setShowResetConfirm(true)}
        onOpenLanding={handleOpenLanding}
      />

      {/* Reset Demo Confirmation Dialog */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="presentation"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-demo-title"
            aria-describedby="reset-demo-desc"
            className="bg-surface rounded-2xl border border-line shadow-xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2
                  id="reset-demo-title"
                  className="text-lg font-bold text-ink tracking-tight"
                >
                  Reset demo data?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                aria-label="Cancel reset demo"
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p id="reset-demo-desc" className="text-sm text-ink-secondary leading-relaxed">
              This will restore the original three fictional patient records (Musa Bello, Ada Eze, and Tunde Balogun) and clear all demo-created drafts, approved notes, undo transactions, and custom activity log entries from this browser.
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-surface hover:bg-surface-subtle text-ink border border-line text-sm font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetDemo}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Confirm Reset Demo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {resetSuccessMessage && (
          <div
            role="status"
            className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-950 shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span className="font-medium">{resetSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setResetSuccessMessage(null)}
              aria-label="Dismiss reset confirmation"
              className="p-1 rounded-md text-emerald-800 hover:bg-emerald-100 transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {selectedPatient ? (
          <PatientDetailView
            patient={selectedPatient}
            allPatients={wardState.patients}
            onBack={handleBackToDashboard}
            onSelectPatient={handleSelectPatient}
            draft={wardState.draftsByPatientId[selectedPatient.id] ?? null}
            activityLog={selectedPatientActivity}
            latestActiveTransaction={selectedLatestActiveTxn}
            onDraftCreated={(draft) => handleDraftCreated(selectedPatient.id, draft)}
            onSaveDraftEdit={(fields) =>
              handleSaveDraftEdit(selectedPatient.id, fields)
            }
            onApproveDraft={(metrics) =>
              handleApproveDraft(selectedPatient.id, metrics)
            }
            onDiscardDraft={() => handleDiscardDraft(selectedPatient.id)}
            onUndoApproval={handleUndoTransaction}
            onClearDraftPreview={() => handleClearDraftPreview(selectedPatient.id)}
          />
        ) : (
          <>
            {activeScreen === 'dashboard' && (
              <DashboardView
                patients={wardState.patients}
                onSelectPatient={handleSelectPatient}
                onOpenPending={() => handleNavigate('pending')}
                draftsByPatientId={wardState.draftsByPatientId}
                activityCountsByPatientId={activityCountsByPatientId}
              />
            )}

            {activeScreen === 'records' && (
              <PatientRecordsView
                patients={wardState.patients}
                onSelectPatient={handleSelectPatient}
                draftsByPatientId={wardState.draftsByPatientId}
                activityCountsByPatientId={activityCountsByPatientId}
              />
            )}

            {activeScreen === 'pending' && (
              <PendingApprovalView
                patients={wardState.patients}
                draftsByPatientId={wardState.draftsByPatientId}
                onSelectPatient={handleSelectPatient}
                onSaveDraftEdit={handleSaveDraftEdit}
                onApproveDraft={handleApproveDraft}
                onDiscardDraft={handleDiscardDraft}
                onUndoApproval={handleUndoTransaction}
                onClearDraftPreview={handleClearDraftPreview}
              />
            )}

            {activeScreen === 'activity' && (
              <ActivityLogView
                patients={wardState.patients}
                activityLog={wardState.activityLog}
                transactions={wardState.transactions}
                onSelectPatient={handleSelectPatient}
                onUndoTransaction={handleUndoTransaction}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-ink-muted">
          <div className="flex items-center gap-2.5">
            <WardNoteLogo size="sm" className="!w-6 !h-6 !rounded-[6px]" />
            <span className="font-semibold text-[#04546E]">WardNote</span>
            <span aria-hidden="true">·</span>
            <span>Speak the care. Keep the doctor in charge.</span>
          </div>
          <p className="text-slate-500">
            Fictional demo data only · Not for use on real patients
          </p>
        </div>
      </footer>
    </div>
  );
}
