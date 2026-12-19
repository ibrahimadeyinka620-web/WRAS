import { ChevronRight, Calendar, Scale, Clock, Pill, Stethoscope, AlertCircle } from 'lucide-react';
import type { Patient } from '../types/patient';
import { formatField, NOT_RECORDED_LABEL } from '../data/patients';

interface PatientCardProps {
  patient: Patient;
  onSelect: (patientId: string) => void;
  hasPendingDraft?: boolean;
  activityCount?: number;
}

export function PatientCard({
  patient,
  onSelect,
  hasPendingDraft = false,
  activityCount,
}: PatientCardProps) {
  const isWeightRecorded = Boolean(patient.weight);
  const isCheckupRecorded = Boolean(patient.nextCheckup);
  const isMedicationRecorded = Boolean(patient.currentMedication);
  const displayedCount = activityCount ?? patient.activities.length;

  return (
    <article
      onClick={() => onSelect(patient.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(patient.id);
        }
      }}
      aria-label={`View details for ${patient.name}, ${patient.bed}`}
      className="group relative bg-surface rounded-2xl border border-line hover:border-teal-500/50 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer focus-visible:outline-teal-600 flex flex-col justify-between"
    >
      <div>
        {/* Top Bed & Updated Row */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-line">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200/60 font-semibold text-xs tabular-nums whitespace-nowrap shrink-0">
              {patient.bed}
            </span>
            <span className="text-xs text-ink-muted whitespace-nowrap">
              Updated {patient.lastUpdated}
            </span>
          </div>
          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 group-hover:text-teal-800 transition-colors whitespace-nowrap shrink-0 pt-0.5">
            <span>View details</span>
            <ChevronRight className="w-4 h-4 text-teal-600 group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
          </span>
        </div>

        {/* Patient Name & Admission */}
        <div className="mt-3.5">
          <h3 className="text-xl font-bold text-ink tracking-tight group-hover:text-teal-900 transition-colors">
            {patient.name}
          </h3>
          <p className="mt-1 text-sm text-ink-secondary leading-snug">
            <span className="font-medium text-ink">Admission:</span>{' '}
            {patient.admissionReason}
          </p>
        </div>

        {/* Pending Draft Notice (distinct from saved record) */}
        {hasPendingDraft && (
          <div className="mt-3 rounded-lg bg-amber-50 border border-amber-300/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 inline-flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>Pending draft — not saved yet</span>
          </div>
        )}

        {/* Latest Note Callout */}
        <div className="mt-3.5 bg-sky-50/70 border border-sky-100 rounded-xl p-3">
          <div className="flex items-start gap-2">
            <Stethoscope className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-[13px] text-ink leading-relaxed">
              <span className="font-semibold text-sky-900 block mb-0.5">
                Latest Note{patient.latestApprovedAt ? ' (Approved)' : ''}
              </span>
              <p className="text-slate-700">{patient.latestNote}</p>
            </div>
          </div>
        </div>

        {/* Vitals & Schedule Rows (full width to avoid cramped columns and date wrapping) */}
        <dl className="mt-4 rounded-xl bg-surface-subtle/80 border border-line/70 divide-y divide-line/70 text-xs">
          {/* Weight */}
          <div className="px-3 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-ink-muted flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0">
              <Scale className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Weight</span>
            </dt>
            <dd className="text-sm font-semibold tabular-nums text-right">
              {isWeightRecorded ? (
                <span className="text-ink whitespace-nowrap">{patient.weight}</span>
              ) : (
                <span className="text-amber-800 font-medium inline-flex items-center gap-1 whitespace-nowrap">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                  {NOT_RECORDED_LABEL}
                </span>
              )}
            </dd>
          </div>

          {/* Current Medication */}
          <div className="px-3 py-2.5 flex items-start justify-between gap-3">
            <dt className="text-ink-muted flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 pt-0.5">
              <Pill className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Medication</span>
            </dt>
            <dd className="text-sm font-medium text-right min-w-0">
              {isMedicationRecorded ? (
                <span className="text-ink font-semibold break-words">{patient.currentMedication}</span>
              ) : (
                <span className="text-slate-500 whitespace-nowrap">{NOT_RECORDED_LABEL}</span>
              )}
            </dd>
          </div>

          {/* Next Checkup */}
          <div className="px-3 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-ink-muted flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0">
              <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Next Checkup</span>
            </dt>
            <dd className="text-sm font-semibold tabular-nums text-right">
              {isCheckupRecorded ? (
                <span className="text-teal-800 whitespace-nowrap">{patient.nextCheckup}</span>
              ) : (
                <span className="text-slate-500 font-medium whitespace-nowrap">{NOT_RECORDED_LABEL}</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 pt-3 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {displayedCount} activity entries
        </span>
        <span className="text-teal-700 font-medium whitespace-nowrap">Tap to open chart →</span>
      </div>
    </article>
  );
}
