import { Bed, Users, AlertCircle, Sparkles } from 'lucide-react';
import type { Patient, StructuredNoteDraft } from '../types/patient';
import { PatientCard } from './PatientCard';

interface DashboardViewProps {
  patients: Patient[];
  onSelectPatient: (patientId: string) => void;
  onOpenPending?: () => void;
  draftsByPatientId?: Record<string, StructuredNoteDraft | null>;
  activityCountsByPatientId?: Record<string, number>;
}

export function DashboardView({
  patients,
  onSelectPatient,
  onOpenPending,
  draftsByPatientId = {},
  activityCountsByPatientId = {},
}: DashboardViewProps) {
  const missingWeightCount = patients.filter((p) => !p.weight).length;
  const pendingDraftCount = patients.filter(
    (p) => draftsByPatientId[p.id]?.status === 'PENDING REVIEW — NOT SAVED'
  ).length;

  return (
    <div className="space-y-6">
      {/* Greeting & Header */}
      <div className="bg-gradient-to-r from-teal-50 via-sky-50 to-white rounded-2xl border border-teal-100 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              <span>Orthopaedic Ward B · Fictional Demo</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Good morning, Doctor
            </h1>
            <p className="mt-1 text-base text-ink-secondary">
              Your ward-round overview
            </p>
          </div>

          {/* Quick Ward Snapshot */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-surface px-4 py-2.5 rounded-xl border border-line shadow-2xs flex items-center gap-2.5">
              <Bed className="w-5 h-5 text-teal-600 shrink-0" aria-hidden="true" />
              <div>
                <span className="text-xs text-ink-muted block leading-none whitespace-nowrap">Total Patients</span>
                <span className="text-lg font-bold text-ink tabular-nums leading-tight whitespace-nowrap">
                  {patients.length} Beds
                </span>
              </div>
            </div>

            {missingWeightCount > 0 && (
              <div className="bg-surface px-4 py-2.5 rounded-xl border border-amber-200/80 shadow-2xs flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                <div>
                  <span className="text-xs text-ink-muted block leading-none whitespace-nowrap">Weight Pending</span>
                  <span className="text-lg font-bold text-amber-800 tabular-nums leading-tight whitespace-nowrap">
                    {missingWeightCount} {missingWeightCount === 1 ? 'Bed' : 'Beds'}
                  </span>
                </div>
              </div>
            )}

            {pendingDraftCount > 0 && (
              <button
                type="button"
                onClick={onOpenPending}
                className="bg-amber-50 hover:bg-amber-100 px-4 py-2.5 rounded-xl border border-amber-300 shadow-2xs flex items-center gap-2.5 text-left transition-colors"
              >
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <div>
                  <span className="text-xs text-amber-900 block leading-none whitespace-nowrap">Pending Review</span>
                  <span className="text-lg font-bold text-amber-950 tabular-nums leading-tight whitespace-nowrap">
                    {pendingDraftCount} {pendingDraftCount === 1 ? 'Draft' : 'Drafts'}
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Patient Cards Section */}
      <section aria-labelledby="ward-cards-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600" aria-hidden="true" />
            <h2
              id="ward-cards-heading"
              className="text-lg font-bold text-ink tracking-tight"
            >
              Assigned Patients ({patients.length})
            </h2>
          </div>
          <span className="text-xs text-ink-muted">
            Tap any card to view full details
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {patients.map((patient) => (
            <PatientCard
              key={patient.id}
              patient={patient}
              onSelect={onSelectPatient}
              hasPendingDraft={
                draftsByPatientId[patient.id]?.status ===
                'PENDING REVIEW — NOT SAVED'
              }
              activityCount={activityCountsByPatientId[patient.id]}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
