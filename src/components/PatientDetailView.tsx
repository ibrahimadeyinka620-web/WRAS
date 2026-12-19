import {
  ArrowLeft,
  Calendar,
  Scale,
  Pill,
  Stethoscope,
  Clock,
  AlertCircle,
  FileText,
  CheckCircle2,
  RotateCcw,
  Edit3,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  ApprovalTransaction,
  ExplicitMetricUpdates,
  Patient,
  StructuredNoteDraft,
} from '../types/patient';
import { NOT_RECORDED_LABEL } from '../data/patients';
import { AskSavedRecordSection } from './AskSavedRecordSection';
import { AddSpokenNoteSection } from './AddSpokenNoteSection';

interface PatientDetailViewProps {
  patient: Patient;
  allPatients: Patient[];
  onBack: () => void;
  onSelectPatient: (patientId: string) => void;
  draft: StructuredNoteDraft | null;
  activityLog: ActivityLogEntry[];
  latestActiveTransaction: ApprovalTransaction | null;
  onDraftCreated: (draft: StructuredNoteDraft) => void;
  onSaveDraftEdit: (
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
  onApproveDraft: (approvedMetrics: ExplicitMetricUpdates) => void;
  onDiscardDraft: () => void;
  onUndoApproval: (transactionId: string) => void;
  onClearDraftPreview: () => void;
}

function getActionBadgeStyle(actionType: ActivityLogEntry['actionType'], undone?: boolean) {
  if (actionType === 'Note approved and saved') {
    return undone
      ? 'bg-slate-100 text-slate-600 border-slate-300 line-through'
      : 'bg-emerald-50 text-emerald-900 border-emerald-200';
  }
  if (actionType === 'Note edited') {
    return 'bg-sky-50 text-sky-900 border-sky-200';
  }
  if (actionType === 'Draft discarded') {
    return 'bg-red-50 text-red-800 border-red-200';
  }
  if (actionType === 'Note undone') {
    return 'bg-slate-100 text-slate-800 border-slate-300';
  }
  return 'bg-teal-50 text-teal-800 border-teal-200/60';
}

function getActionDotStyle(actionType: ActivityLogEntry['actionType'], undone?: boolean) {
  if (actionType === 'Note approved and saved') {
    return undone ? 'bg-slate-400 ring-slate-100' : 'bg-emerald-600 ring-emerald-100';
  }
  if (actionType === 'Note edited') return 'bg-sky-600 ring-sky-100';
  if (actionType === 'Draft discarded') return 'bg-red-500 ring-red-100';
  if (actionType === 'Note undone') return 'bg-slate-600 ring-slate-200';
  return 'bg-teal-600 ring-teal-100';
}

export function PatientDetailView({
  patient,
  allPatients,
  onBack,
  onSelectPatient,
  draft,
  activityLog,
  latestActiveTransaction,
  onDraftCreated,
  onSaveDraftEdit,
  onApproveDraft,
  onDiscardDraft,
  onUndoApproval,
  onClearDraftPreview,
}: PatientDetailViewProps) {
  const isWeightRecorded = Boolean(patient.weight);
  const isCheckupRecorded = Boolean(patient.nextCheckup);
  const isMedicationRecorded = Boolean(patient.currentMedication);
  const savedNotes = patient.savedNotes ?? [];

  return (
    <div className="space-y-6">
      {/* Top Back Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to ward-round overview"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-surface hover:bg-surface-subtle text-ink font-semibold text-sm border border-line shadow-xs inline-flex items-center gap-2 transition-colors focus-visible:outline-teal-600"
        >
          <ArrowLeft className="w-4 h-4 text-teal-700" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>

        {/* Quick Bed Switcher */}
        <div className="flex items-center gap-1.5 bg-surface p-1 rounded-xl border border-line shadow-xs">
          <span className="text-xs text-ink-muted px-2 hidden sm:inline">Jump to:</span>
          {allPatients.map((p) => {
            const isCurrent = p.id === patient.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPatient(p.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isCurrent
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-surface-subtle hover:bg-teal-50 text-ink-secondary hover:text-teal-800'
                }`}
              >
                {p.bed}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Patient Record Header */}
      <section
        aria-labelledby="patient-heading"
        className="bg-surface rounded-2xl border border-line shadow-xs p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-sm tabular-nums">
              {patient.bed}
            </span>
            <span className="text-xs sm:text-sm text-ink-muted">
              Fictional Patient Record
            </span>
          </div>
          <div className="text-xs sm:text-sm text-ink-secondary tabular-nums flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <span>
              Last updated: <strong className="font-semibold text-ink">{patient.lastUpdated}</strong>
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h1
              id="patient-heading"
              className="text-2xl sm:text-3xl font-bold text-ink tracking-tight"
            >
              {patient.name}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-ink-secondary">
              Ward B · Orthopaedic &amp; Surgical Observation
            </p>
          </div>
          {patient.latestApprovedAt && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold tabular-nums">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Latest approved update: {patient.latestApprovedAt}</span>
            </div>
          )}
        </div>

        {/* Structured Patient Details Cards */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface-subtle/80 rounded-xl p-4 border border-line/70">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wider">
              <FileText className="w-4 h-4 text-teal-600" aria-hidden="true" />
              <span>Admission Reason</span>
            </div>
            <p className="mt-2 text-base font-semibold text-ink leading-relaxed">
              {patient.admissionReason}
            </p>
          </div>

          <div className="bg-surface-subtle/80 rounded-xl p-4 border border-line/70">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wider">
              <Scale className="w-4 h-4 text-teal-600" aria-hidden="true" />
              <span>Saved Weight</span>
            </div>
            <div className="mt-2 text-base font-semibold tabular-nums">
              {isWeightRecorded ? (
                <span className="text-ink">{patient.weight}</span>
              ) : (
                <span className="text-amber-800 font-medium inline-flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  {NOT_RECORDED_LABEL}
                </span>
              )}
            </div>
          </div>

          <div className="bg-surface-subtle/80 rounded-xl p-4 border border-line/70">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wider">
              <Pill className="w-4 h-4 text-teal-600" aria-hidden="true" />
              <span>Current Medication</span>
            </div>
            <div className="mt-2 text-base">
              {isMedicationRecorded ? (
                <span className="font-semibold text-ink">{patient.currentMedication}</span>
              ) : (
                <span className="text-slate-500 font-medium">{NOT_RECORDED_LABEL}</span>
              )}
            </div>
          </div>

          <div className="bg-surface-subtle/80 rounded-xl p-4 border border-line/70">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wider">
              <Calendar className="w-4 h-4 text-teal-600" aria-hidden="true" />
              <span>Next Checkup</span>
            </div>
            <div className="mt-2 text-base tabular-nums">
              {isCheckupRecorded ? (
                <span className="font-semibold text-teal-900">{patient.nextCheckup}</span>
              ) : (
                <span className="text-slate-500 font-medium">{NOT_RECORDED_LABEL}</span>
              )}
            </div>
          </div>
        </div>

        {/* Latest Note Callout */}
        <div className="mt-5 bg-sky-50/80 border border-sky-200/80 rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <Stethoscope className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-xs font-bold text-sky-900 uppercase tracking-wider">
                  Latest Ward Note
                </h2>
                <p
                  data-testid="patient-latest-note"
                  className="text-base text-slate-800 font-medium leading-relaxed"
                >
                  {patient.latestNote}
                </p>
                <p className="text-xs text-sky-700/80 pt-1">
                  {patient.latestApprovedAt
                    ? `Approved and saved on ${patient.latestApprovedAt}`
                    : `Recorded during ward round on ${patient.lastUpdated}`}
                </p>
              </div>
            </div>

            {latestActiveTransaction && (
              <button
                type="button"
                onClick={() => onUndoApproval(latestActiveTransaction.id)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Undo Last Approved Note</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Add Spoken Note & Pending Approval Workflow */}
      <AddSpokenNoteSection
        patient={patient}
        draft={draft}
        onDraftCreated={onDraftCreated}
        onSaveDraftEdit={onSaveDraftEdit}
        onApproveDraft={onApproveDraft}
        onDiscardDraft={onDiscardDraft}
        onUndoApproval={onUndoApproval}
        onClearDraftPreview={onClearDraftPreview}
      />

      {/* Saved Ward Notes History (Approved Notes Only) */}
      {savedNotes.length > 0 && (
        <section
          aria-labelledby="saved-notes-heading"
          className="bg-surface rounded-2xl border border-emerald-200/80 shadow-xs p-5 sm:p-7 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-100">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              <h2
                id="saved-notes-heading"
                className="text-lg font-bold text-ink tracking-tight"
              >
                Approved Saved Notes
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md tabular-nums">
              {savedNotes.length} saved
            </span>
          </div>

          <ul className="space-y-3" role="list">
            {savedNotes.map((note, idx) => {
              const isMostRecentActive =
                latestActiveTransaction?.id === note.transactionId;
              return (
                <li
                  key={note.id}
                  className="rounded-xl bg-emerald-50/40 border border-emerald-200/70 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-emerald-900 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                        APPROVED AND SAVED
                      </span>
                      {idx === 0 && (
                        <span className="text-[11px] font-semibold text-teal-800">
                          Most recent
                        </span>
                      )}
                    </div>
                    <time className="text-xs text-ink-muted tabular-nums">
                      Approved {note.approvedAt}
                    </time>
                  </div>

                  <p className="text-sm font-semibold text-ink leading-relaxed">
                    {note.summary}
                  </p>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 pt-1">
                    <div>
                      <dt className="font-semibold text-slate-500">Observations</dt>
                      <dd>{note.observations}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Follow-up tasks</dt>
                      <dd>{note.followUpTasks}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Measurements</dt>
                      <dd className="tabular-nums">{note.measurements}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Time references</dt>
                      <dd>{note.timeReferences}</dd>
                    </div>
                  </dl>

                  {note.appliedMetricUpdates && (
                    <div className="text-xs text-emerald-900 bg-white/90 border border-emerald-200 rounded-lg px-3 py-1.5">
                      <span className="font-semibold">Approved chart updates: </span>
                      {[
                        note.appliedMetricUpdates.weight && `Weight → ${note.appliedMetricUpdates.weight}`,
                        note.appliedMetricUpdates.currentMedication &&
                          `Medication → ${note.appliedMetricUpdates.currentMedication}`,
                        note.appliedMetricUpdates.nextCheckup &&
                          `Next checkup → ${note.appliedMetricUpdates.nextCheckup}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200/60">
                    <p className="text-[11px] text-slate-600 italic">
                      Original spoken note: “{note.originalSpokenNote}”
                    </p>
                    {isMostRecentActive && (
                      <button
                        type="button"
                        onClick={() => onUndoApproval(note.transactionId)}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Undo</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Ask Saved Record Section (Only sees approved saved record!) */}
      <AskSavedRecordSection patient={patient} />

      {/* Activity Log Section (Per Patient, Newest First) */}
      <section
        aria-labelledby="activity-heading"
        className="bg-surface rounded-2xl border border-line shadow-xs p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" aria-hidden="true" />
            <h2
              id="activity-heading"
              className="text-lg font-bold text-ink tracking-tight"
            >
              Activity Log Section
            </h2>
          </div>
          <span className="text-xs text-ink-muted tabular-nums">
            {activityLog.length} logged events
          </span>
        </div>

        {activityLog.length === 0 ? (
          <p className="text-sm text-ink-muted py-4">No activity logged yet.</p>
        ) : (
          <ol className="relative border-l-2 border-teal-100 ml-3 space-y-5 py-2">
            {activityLog.map((entry) => (
              <li key={entry.id} className="ml-5 relative">
                <span
                  className={`absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white ring-2 ${getActionDotStyle(
                    entry.actionType,
                    entry.undone
                  )}`}
                />
                <div className="bg-surface-subtle/60 border border-line/60 rounded-xl p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${getActionBadgeStyle(
                          entry.actionType,
                          entry.undone
                        )}`}
                      >
                        {entry.actionType === 'Note approved and saved' && (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {entry.actionType === 'Note edited' && (
                          <Edit3 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {entry.actionType === 'Draft discarded' && (
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {entry.actionType === 'Note undone' && (
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        )}
                        {entry.actionType}
                      </span>
                      {entry.undone && (
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-200/70 px-1.5 py-0.5 rounded">
                          Undone
                        </span>
                      )}
                    </div>
                    <time className="text-xs text-ink-muted tabular-nums">
                      {entry.timestamp}
                    </time>
                  </div>

                  <p className="text-sm text-ink leading-relaxed font-medium">
                    {entry.description}
                  </p>

                  {(entry.previousValue || entry.newValue) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                      {entry.previousValue && (
                        <div className="bg-white rounded-lg p-2 border border-line/80">
                          <span className="font-semibold text-slate-500 block">
                            Previous value
                          </span>
                          <span className="text-slate-700">{entry.previousValue}</span>
                        </div>
                      )}
                      {entry.newValue && (
                        <div className="bg-white rounded-lg p-2 border border-line/80">
                          <span className="font-semibold text-slate-500 block">
                            New value
                          </span>
                          <span className="text-slate-900 font-medium">{entry.newValue}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
