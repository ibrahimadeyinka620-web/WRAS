import type { Patient } from '../types/patient';

export const NOT_RECORDED_LABEL = 'Not recorded.';

export const FICTIONAL_PATIENTS: Patient[] = [
  {
    id: 'musa-bello',
    name: 'Musa Bello',
    bed: 'Bed 1',
    admissionReason: 'Post-operative observation',
    weight: '68 kg',
    lastUpdated: 'December 18, 2026',
    latestNote: 'Patient reports reduced pain.',
    currentMedication: null, // Not recorded.
    nextCheckup: 'December 20, 2026',
    activities: [
      {
        id: 'act-1',
        timestamp: 'Dec 18, 2026 · 08:30 AM',
        category: 'Observation',
        description: 'Morning round check completed. Patient reports reduced pain.',
      },
      {
        id: 'act-2',
        timestamp: 'Dec 17, 2026 · 03:15 PM',
        category: 'Vitals',
        description: 'Post-operative vitals logged. Recorded weight: 68 kg.',
      },
      {
        id: 'act-3',
        timestamp: 'Dec 17, 2026 · 09:00 AM',
        category: 'Admission',
        description: 'Admitted to Bed 1 for post-operative observation.',
      },
    ],
  },
  {
    id: 'ada-eze',
    name: 'Ada Eze',
    bed: 'Bed 2',
    admissionReason: 'Observation following a fictional injury',
    weight: null, // Not recorded.
    lastUpdated: 'December 18, 2026',
    latestNote: 'Patient is awaiting a routine review.',
    currentMedication: null, // Not recorded.
    nextCheckup: null, // Not recorded.
    activities: [
      {
        id: 'act-4',
        timestamp: 'Dec 18, 2026 · 09:15 AM',
        category: 'Review',
        description: 'Routine morning assessment. Patient is awaiting a routine review.',
      },
      {
        id: 'act-5',
        timestamp: 'Dec 17, 2026 · 05:40 PM',
        category: 'Admission',
        description: 'Admitted to Bed 2 for observation following a fictional injury. Admission weight not yet recorded.',
      },
    ],
  },
  {
    id: 'tunde-balogun',
    name: 'Tunde Balogun',
    bed: 'Bed 3',
    admissionReason: 'Post-operative recovery observation',
    weight: '72 kg',
    lastUpdated: 'December 17, 2026',
    latestNote: 'Routine observation recorded.',
    currentMedication: null, // Not recorded.
    nextCheckup: 'December 20, 2026',
    activities: [
      {
        id: 'act-6',
        timestamp: 'Dec 17, 2026 · 04:30 PM',
        category: 'Observation',
        description: 'Routine observation recorded. Recovery progressing smoothly.',
      },
      {
        id: 'act-7',
        timestamp: 'Dec 16, 2026 · 02:00 PM',
        category: 'Admission',
        description: 'Admitted to Bed 3 for post-operative recovery observation. Weight: 72 kg.',
      },
    ],
  },
];

export function formatField(value: string | null | undefined): string {
  if (!value || value.trim() === '') {
    return NOT_RECORDED_LABEL;
  }
  return value;
}
