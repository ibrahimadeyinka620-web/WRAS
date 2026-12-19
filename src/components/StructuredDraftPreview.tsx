import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Trash2,
} from 'lucide-react';
import type {
  ExplicitMetricUpdates,
  Patient,
  StructuredNoteDraft,
} from '../types/patient';
import { isMeaningfulValue } from '../lib/wardStore';
import { WorkflowStepper } from './WorkflowStepper';

interface StructuredDraftPreviewProps {
  patient: Patient;
  draft: StructuredNoteDraft;
  onSaveEdit: (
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
  onStartNewNote: () => void;
  onProcessAgain?: () => void;
  isProcessing?: boolean;
}

export function StructuredDraftPreview({
  patient,
  draft,
  onSaveEdit,
  onApproveDraft,
  onDiscardDraft,
  onUndoApproval,
  onStartNewNote,
  onProcessAgain,
  isProcessing = false,
}: StructuredDraftPreviewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [editValues, setEditValues] = useState({
    observations: draft.observations,
    symptomsOrReportedChanges: draft.symptomsOrReportedChanges,
    measurements: draft.measurements,
    followUpTasks: draft.followUpTasks,
    timeReferences: draft.timeReferences,
    uncertainties: draft.uncertainties,
  });

  // Explicit opt-in metric updates — NEVER applied automatically
  const [applyWeight, setApplyWeight] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [applyMedication, setApplyMedication] = useState(false);
  const [medicationInput, setMedicationInput] = useState('');
  const [applyCheckup, setApplyCheckup] = useState(false);
  const [checkupInput, setCheckupInput] = useState('');
  const [showMetricOverrides, setShowMetricOverrides] = useState(false);

  // Sync edit values whenever draft changes (e.g. re-processed or switched patient)
  useEffect(() => {
    setEditValues({
      observations: draft.observations,
      symptomsOrReportedChanges: draft.symptomsOrReportedChanges,
      measurements: draft.measurements,
      followUpTasks: draft.followUpTasks,
      timeReferences: draft.timeReferences,
      uncertainties: draft.uncertainties,
    });
    setIsEditing(false);
    setConfirmingSkip(false);
    setApplyWeight(false);
    setWeightInput('');
    setApplyMedication(false);
    setMedicationInput('');
    setApplyCheckup(false);
    setCheckupInput('');
    setShowMetricOverrides(false);
  }, [draft.id, draft.observations, draft.symptomsOrReportedChanges, draft.measurements, draft.followUpTasks, draft.timeReferences, draft.uncertainties]);

  const isPending = draft.status === 'PENDING REVIEW — NOT SAVED';
  const isApproved = draft.status === 'APPROVED AND SAVED';
  const isUndone = draft.status === 'UNDONE';

  const currentStep: 1 | 2 | 3 | 4 = isApproved
    ? 4
    : draft.reviewed || isEditing
    ? 3
    : 2;

  function handleSaveEditClick() {
    onSaveEdit(editValues);
    setIsEditing(false);
  }

  function handleApproveClick() {
    const approvedMetrics: ExplicitMetricUpdates = {};
    if (applyWeight && isMeaningfulValue(weightInput)) {
      approvedMetrics.weight = weightInput.trim();
    }
    if (applyMedication && isMeaningfulValue(medicationInput)) {
      approvedMetrics.currentMedication = medicationInput.trim();
    }
    if (applyCheckup && isMeaningfulValue(checkupInput)) {
      approvedMetrics.nextCheckup = checkupInput.trim();
    }
    onApproveDraft(approvedMetrics);
  }

  const containerClasses = isApproved
    ? 'bg-emerald-50/60 border-2 border-emerald-300'
    : isUndone
    ? 'bg-slate-50 border-2 border-slate-300'
    : 'bg-amber-50/70 border-2 border-amber-300/80';

  const headerBorderClasses = isApproved
    ? 'border-emerald-200'
    : isUndone
    ? 'border-slate-200'
    : 'border-amber-200';

  return (
    <div
      data-testid="structured-draft-preview"
      className={`${containerClasses} rounded-2xl p-4 sm:p-6 shadow-sm space-y-4 transition-colors`}
    >
      {/* Workflow Stepper */}
      <WorkflowStepper currentStep={currentStep} status={draft.status} />

      {/* Header with Title and Status Flag */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b ${headerBorderClasses}`}
      >
        <div>
          <div className="flex items-center gap-2">
            {isApproved ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            ) : isUndone ? (
              <RotateCcw className="w-5 h-5 text-slate-600" aria-hidden="true" />
            ) : (
              <FileCheck className="w-5 h-5 text-amber-700" aria-hidden="true" />
            )}
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">
              Structured Note Preview
            </h3>
          </div>
          <p className="text-xs text-slate-700 mt-0.5">
            {isApproved ? 'Doctor-approved note for' : isUndone ? 'Undone transaction for' : 'AI-extracted clinical draft for'}{' '}
            <strong>{draft.patientName}</strong> ({draft.bed})
          </p>
        </div>

        {/* Distinct Status Badge */}
        {isApproved ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider shadow-xs">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>APPROVED AND SAVED</span>
          </div>
        ) : isUndone ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-600 text-white font-bold text-xs uppercase tracking-wider shadow-xs">
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>UNDONE</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-xs">
            <AlertCircle className="w-4 h-4 text-slate-950 shrink-0" aria-hidden="true" />
            <span>PENDING REVIEW — NOT SAVED</span>
          </div>
        )}
      </div>

      {/* Status Confirmation / Timestamp Notice */}
      {isApproved ? (
        <div
          role="status"
          className="bg-white/95 rounded-xl p-3.5 border border-emerald-200 text-xs sm:text-sm text-emerald-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Approved and saved to {draft.patientName}’s record.
              </p>
              <p className="text-xs text-emerald-800/90 mt-0.5 tabular-nums">
                Draft created: {draft.createdAt} · Approved: {draft.approvedAt}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {draft.transactionId && (
              <button
                type="button"
                onClick={() => onUndoApproval(draft.transactionId!)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartNewNote}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>New Note</span>
            </button>
          </div>
        </div>
      ) : isUndone ? (
        <div
          role="status"
          className="bg-white/95 rounded-xl p-3.5 border border-slate-300 text-xs sm:text-sm text-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <RotateCcw className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Approval undone. Previous record for {draft.patientName} was restored.
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                This action is recorded in the Activity Log.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartNewNote}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shrink-0 transition-colors"
          >
            Dismiss Preview
          </button>
        </div>
      ) : (
        <div className="bg-white/85 rounded-xl p-3 border border-amber-200/70 text-xs text-amber-950 leading-relaxed flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              Created at <strong className="tabular-nums">{draft.createdAt}</strong>
              {draft.editedAt && (
                <>
                  {' '}· Reviewed &amp; edited at <strong className="tabular-nums">{draft.editedAt}</strong>
                </>
              )}
              . This draft has <strong>not</strong> been saved to the patient chart yet.
            </span>
          </div>
          {draft.reviewed && (
            <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-semibold text-[11px]">
              Edited — approval still required
            </span>
          )}
        </div>
      )}

      {/* Structured Fields or Inline Edit Form */}
      {isEditing && isPending ? (
        <div className="space-y-3.5 bg-white p-4 rounded-xl border border-amber-200">
          <p className="text-xs text-slate-600">
            Review and correct any AI-extracted field below. Saving edits updates the pending draft only; click <strong>Approve &amp; Save</strong> afterwards to commit to the chart.
          </p>

          <div>
            <label
              htmlFor={`edit-observations-${draft.id}`}
              className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
            >
              Observations
            </label>
            <textarea
              id={`edit-observations-${draft.id}`}
              rows={2}
              value={editValues.observations}
              onChange={(e) => setEditValues({ ...editValues, observations: e.target.value })}
              className="w-full text-sm p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`edit-symptoms-${draft.id}`}
              className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
            >
              Symptoms / Reported Changes
            </label>
            <textarea
              id={`edit-symptoms-${draft.id}`}
              rows={2}
              value={editValues.symptomsOrReportedChanges}
              onChange={(e) =>
                setEditValues({ ...editValues, symptomsOrReportedChanges: e.target.value })
              }
              className="w-full text-sm p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor={`edit-measurements-${draft.id}`}
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Measurements
              </label>
              <input
                id={`edit-measurements-${draft.id}`}
                type="text"
                value={editValues.measurements}
                onChange={(e) => setEditValues({ ...editValues, measurements: e.target.value })}
                className="w-full text-sm p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={`edit-followup-${draft.id}`}
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Follow-up Tasks
              </label>
              <input
                id={`edit-followup-${draft.id}`}
                type="text"
                value={editValues.followUpTasks}
                onChange={(e) => setEditValues({ ...editValues, followUpTasks: e.target.value })}
                className="w-full text-sm p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor={`edit-timeref-${draft.id}`}
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
              >
                Time References
              </label>
              <input
                id={`edit-timeref-${draft.id}`}
                type="text"
                value={editValues.timeReferences}
                onChange={(e) => setEditValues({ ...editValues, timeReferences: e.target.value })}
                className="w-full text-sm p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`edit-uncertainties-${draft.id}`}
              className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1"
            >
              Uncertainties / Limitations
            </label>
            <input
              id={`edit-uncertainties-${draft.id}`}
              type="text"
              value={editValues.uncertainties}
              onChange={(e) => setEditValues({ ...editValues, uncertainties: e.target.value })}
              className="w-full text-sm p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* Preserved Original Note (Read-Only) */}
          <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Original spoken note (preserved): </span>
            <span className="italic">“{draft.originalSpokenNote}”</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveEditClick}
              className="min-h-[42px] px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 inline-flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Save Edits to Draft</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="min-h-[42px] px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`space-y-3 bg-white rounded-xl p-4 border ${
            isApproved
              ? 'border-emerald-200/90'
              : isUndone
              ? 'border-slate-200'
              : 'border-amber-200/80'
          }`}
        >
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
              <dt className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                Observation
              </dt>
              <dd className="mt-1 text-slate-900 font-medium leading-relaxed">
                {draft.observations}
              </dd>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
              <dt className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                Symptoms / Reported Changes
              </dt>
              <dd className="mt-1 text-slate-900 font-medium leading-relaxed">
                {draft.symptomsOrReportedChanges}
              </dd>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
              <dt className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Measurements
              </dt>
              <dd className="mt-1 text-slate-900 font-semibold tabular-nums">
                {draft.measurements}
              </dd>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
              <dt className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Follow-up Tasks
              </dt>
              <dd className="mt-1 text-slate-900 font-medium">
                {draft.followUpTasks}
              </dd>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
              <dt className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Time References
              </dt>
              <dd className="mt-1 text-slate-900 font-medium">
                {draft.timeReferences}
              </dd>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
              <dt className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                Uncertainties
              </dt>
              <dd className="mt-1 text-slate-800 text-xs leading-relaxed">
                {draft.uncertainties}
              </dd>
            </div>
          </dl>

          <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Original spoken note: </span>
            <span className="italic">“{draft.originalSpokenNote}”</span>
          </div>
        </div>
      )}

      {/* Optional Explicit Patient Metric Updates (Opt-in Only, Never Auto-Applied) */}
      {isPending && !isEditing && (
        <div className="bg-white/90 rounded-xl border border-line p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-800">
                Optional chart metric updates
              </p>
              <p className="text-[11px] text-slate-600">
                Weight, medication, and checkup date are never overwritten automatically. Check only if you explicitly want to update a field upon approval.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMetricOverrides((prev) => !prev)}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 shrink-0 px-2.5 py-1 rounded-lg hover:bg-teal-50 transition-colors"
            >
              {showMetricOverrides ? 'Hide' : 'Update fields'}
            </button>
          </div>

          {showMetricOverrides && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-line">
              <label className="space-y-1.5 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={applyWeight}
                    onChange={(e) => setApplyWeight(e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  Update weight
                </span>
                <input
                  type="text"
                  disabled={!applyWeight}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={patient.weight ?? 'e.g. 64 kg'}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs disabled:bg-slate-100 disabled:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={applyMedication}
                    onChange={(e) => setApplyMedication(e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  Update medication
                </span>
                <input
                  type="text"
                  disabled={!applyMedication}
                  value={medicationInput}
                  onChange={(e) => setMedicationInput(e.target.value)}
                  placeholder={patient.currentMedication ?? 'e.g. Paracetamol 500mg'}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs disabled:bg-slate-100 disabled:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={applyCheckup}
                    onChange={(e) => setApplyCheckup(e.target.checked)}
                    className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  Update next checkup
                </span>
                <input
                  type="text"
                  disabled={!applyCheckup}
                  value={checkupInput}
                  onChange={(e) => setCheckupInput(e.target.value)}
                  placeholder={patient.nextCheckup ?? 'e.g. December 21, 2026'}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs disabled:bg-slate-100 disabled:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {/* Skip / Discard Confirmation Prompt */}
      {isPending && confirmingSkip && (
        <div
          role="alertdialog"
          aria-labelledby={`confirm-discard-title-${draft.id}`}
          className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3"
        >
          <div>
            <h4 id={`confirm-discard-title-${draft.id}`} className="text-sm font-bold text-red-950">
              Discard this pending draft?
            </h4>
            <p className="text-xs text-red-800 mt-0.5">
              This will skip and remove the draft for {draft.patientName} ({draft.bed}). The saved patient record will not be changed, and this action will be logged.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmingSkip(false);
                onDiscardDraft();
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Confirm Discard</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmingSkip(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold transition-colors"
            >
              Keep Draft
            </button>
          </div>
        </div>
      )}

      {/* Three Primary Actions: Approve & Save, Edit, Skip (+ secondary Process Again) */}
      {isPending && !isEditing && !confirmingSkip && (
        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleApproveClick}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Approve &amp; Save</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <Edit3 className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmingSkip(true)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white hover:bg-red-50 text-red-700 border border-red-200 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <SkipForward className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
              <span>Skip</span>
            </button>
          </div>

          {onProcessAgain && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onProcessAgain}
                disabled={isProcessing}
                className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white/70 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Process Again with AI</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
