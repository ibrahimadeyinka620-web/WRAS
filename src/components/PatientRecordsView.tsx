import { useState } from 'react';
import { Search, Users, AlertCircle } from 'lucide-react';
import type { Patient, StructuredNoteDraft } from '../types/patient';
import { PatientCard } from './PatientCard';

interface PatientRecordsViewProps {
  patients: Patient[];
  onSelectPatient: (patientId: string) => void;
  draftsByPatientId?: Record<string, StructuredNoteDraft | null>;
  activityCountsByPatientId?: Record<string, number>;
}

export function PatientRecordsView({
  patients,
  onSelectPatient,
  draftsByPatientId = {},
  activityCountsByPatientId = {},
}: PatientRecordsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPatients = patients.filter((patient) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      patient.name.toLowerCase().includes(q) ||
      patient.bed.toLowerCase().includes(q) ||
      patient.admissionReason.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-surface rounded-2xl border border-line p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-6 h-6 text-teal-600" aria-hidden="true" />
              <h1 className="text-2xl font-bold text-ink tracking-tight">
                Patient Records
              </h1>
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Centralized fictional records directory for Orthopaedic Ward B
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by name or bed…"
              aria-label="Filter patients by name or bed"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-surface-subtle/80 border border-line rounded-xl text-ink placeholder:text-ink-muted focus:border-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Patient List */}
      {filteredPatients.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-line p-8 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-base font-semibold text-ink">No patients match “{searchTerm}”</p>
          <p className="text-sm text-ink-muted">Clear the filter to see all ward patients.</p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="mt-2 px-4 py-2 bg-teal-50 text-teal-700 text-xs font-semibold rounded-lg hover:bg-teal-100"
          >
            Clear Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPatients.map((patient) => (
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
      )}
    </div>
  );
}
