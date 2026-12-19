import { ArrowRight, CheckCircle2, ClipboardCheck, FileText } from 'lucide-react';
import type {
  ExplicitMetricUpdates,
  Patient,
  StructuredNoteDraft,
} from '../types/patient';
import { StructuredDraftPreview } from './StructuredDraftPreview';

interface PendingApprovalViewProps {
  patients: Patient[];
  draftsByPatientId: Record<string, StructuredNoteDraft | null>;
  onSelectPatient: (patientId: string) => void;
  onSaveDraftEdit: (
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
  ) => void;
  onApproveDraft: (patientId: string, approvedMetrics: ExplicitMetricUpdates) => void;
  onDiscardDraft: (patientId: string) => void;
  onUndoApproval: (transactionId: string) => void;
  onClearDraftPreview: (patientId: string) => void;
}

export function PendingApprovalView({
  patients,
  draftsByPatientId,
  onSelectPatient,
  onSaveDraftEdit,
  onApproveDraft,
  onDiscardDraft,
  onUndoApproval,
  onClearDraftPreview,
}: PendingApprovalViewProps) {
  const pendingItems = patients
    .map((patient) => ({ patient, draft: draftsByPatientId[patient.id] ?? null }))
    .filter(
      (item): item is { patient: Patient; draft: StructuredNoteDraft } =>
        item.draft !== null && item.draft.status === 'PENDING REVIEW — NOT SAVED'
    );

  const recentNonPendingItems = patients
    .map((patient) => ({ patient, draft: draftsByPatientId[patient.id] ?? null }))
    .filter(
      (item): item is { patient: Patient; draft: StructuredNoteDraft } =>
        item.draft !== null &&
        (item.draft.status === 'APPROVED AND SAVED' || item.draft.status === 'UNDONE')
    );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-surface rounded-2xl border border-line p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-ink tracking-tight">
                Pending Approval
              </h1>
              <p className="text-sm text-ink-secondary mt-0.5">
                Review AI-structured drafts before they are saved to any fictional patient record. Nothing is saved automatically.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-subtle border border-line text-xs font-semibold text-ink shrink-0 self-start sm:self-center">
            <span className="tabular-nums text-base font-bold text-amber-800">
              {pendingItems.length}
            </span>
            <span className="text-ink-secondary">
              {pendingItems.length === 1 ? 'draft awaiting review' : 'drafts awaiting review'}
            </span>
          </div>
        </div>
      </div>

      {/* Active Pending Drafts */}
      {pendingItems.length === 0 ? (
        <section
          aria-labelledby="no-pending-heading"
          className="bg-surface rounded-2xl border border-line p-8 text-center space-y-4 shadow-xs"
        >
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 id="no-pending-heading" className="text-lg font-bold text-ink">
              No pending drafts awaiting review
            </h2>
            <p className="text-sm text-ink-secondary">
              Open a patient chart and use <strong className="text-ink">Add Spoken Note</strong> to dictate or type a ward-round note. AI-structured drafts appear here until you approve or discard them.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {patients.map((patient) => (
              <button
                key={patient.id}
                type="button"
                onClick={() => onSelectPatient(patient.id)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                <span>
                  {patient.bed} — {patient.name}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section aria-label="Drafts awaiting doctor approval" className="space-y-5">
          {pendingItems.map(({ patient, draft }) => (
            <div key={draft.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-xs text-ink-secondary">
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200/70 font-semibold tabular-nums">
                    {patient.bed}
                  </span>
                  <span className="font-semibold text-ink">{patient.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>Current saved note: “{patient.latestNote}”</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPatient(patient.id)}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
                >
                  <span>Open full chart</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <StructuredDraftPreview
                patient={patient}
                draft={draft}
                onSaveEdit={(fields) => onSaveDraftEdit(patient.id, fields)}
                onApproveDraft={(metrics) => onApproveDraft(patient.id, metrics)}
                onDiscardDraft={() => onDiscardDraft(patient.id)}
                onUndoApproval={onUndoApproval}
                onStartNewNote={() => onSelectPatient(patient.id)}
              />
            </div>
          ))}
        </section>
      )}

      {/* Recently Actioned Drafts (for instant Undo or dismissal) */}
      {recentNonPendingItems.length > 0 && (
        <section aria-labelledby="recent-reviews-heading" className="space-y-4">
          <h2
            id="recent-reviews-heading"
            className="text-sm font-bold text-ink-muted uppercase tracking-wider px-1"
          >
            Recently Reviewed Drafts
          </h2>
          {recentNonPendingItems.map(({ patient, draft }) => (
            <div key={draft.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold text-ink-secondary">
                  {patient.bed} — {patient.name}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectPatient(patient.id)}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
                >
                  <span>Open full chart</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <StructuredDraftPreview
                patient={patient}
                draft={draft}
                onSaveEdit={(fields) => onSaveDraftEdit(patient.id, fields)}
                onApproveDraft={(metrics) => onApproveDraft(patient.id, metrics)}
                onDiscardDraft={() => onDiscardDraft(patient.id)}
                onUndoApproval={onUndoApproval}
                onStartNewNote={() => onClearDraftPreview(patient.id)}
              />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
