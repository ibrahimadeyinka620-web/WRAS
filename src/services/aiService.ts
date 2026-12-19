import type { Patient, StructuredNoteDraft } from '../types/patient';
import type { StructuredFieldsResult } from '../server/gemini';

export interface StructureNoteResponse {
  draft: StructuredNoteDraft;
  error?: string;
}

export interface AskRecordResponse {
  answer: string;
  error?: string;
}

/**
 * Sends a natural language note to the server-side Gemini API to extract
 * structured fields without guessing or diagnosing.
 */
export async function requestStructuredNote(
  patient: Patient,
  spokenText: string
): Promise<StructuredNoteDraft> {
  const trimmed = spokenText.trim();
  if (!trimmed) {
    throw new Error('Please enter or dictate a note before processing.');
  }

  const response = await fetch('/api/ai/structure-note', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patient, spokenText: trimmed }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to process note with AI.');
  }

  const fields = data.data as StructuredFieldsResult;

  const draft: StructuredNoteDraft = {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    patientId: patient.id,
    patientName: patient.name,
    bed: patient.bed,
    observations: fields.observations,
    symptomsOrReportedChanges: fields.symptomsOrReportedChanges,
    measurements: fields.measurements,
    followUpTasks: fields.followUpTasks,
    timeReferences: fields.timeReferences,
    uncertainties: fields.uncertainties,
    originalSpokenNote: fields.originalSpokenNote || trimmed,
    createdAt: new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    status: 'PENDING REVIEW — NOT SAVED',
  };

  return draft;
}

/**
 * Asks a question strictly grounded in the patient's saved records.
 */
export async function requestSavedRecordAnswer(
  patient: Patient,
  question: string
): Promise<string> {
  const trimmed = question.trim();
  if (!trimmed) {
    return 'Please enter or speak a question about this patient’s saved records.';
  }

  const response = await fetch('/api/ai/ask-record', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patient, question: trimmed }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to query saved patient record.');
  }

  return data.answer as string;
}
