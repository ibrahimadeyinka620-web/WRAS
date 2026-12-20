import { GoogleGenAI } from '@google/genai';
import type { Patient, StructuredNoteDraft } from '../types/patient';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

export const GUARDRAIL_REFUSAL =
  'I only track saved records and approved notes. I cannot guess or give medical advice.';

export const NOT_RECORDED_REPLY = 'Not recorded yet.';

export interface StructuredFieldsResult {
  observations: string;
  symptomsOrReportedChanges: string;
  measurements: string;
  followUpTasks: string;
  timeReferences: string;
  uncertainties: string;
  originalSpokenNote: string;
}

/**
 * Transforms messy natural-language notes into structured clinical drafts
 * using Gemini API with JSON Schema enforcement.
 */
export async function structureSpokenNote(
  patient: Patient,
  spokenText: string
): Promise<StructuredFieldsResult> {
  const cleanInput = spokenText.trim();
  if (!cleanInput) {
    throw new Error('Spoken note text is empty.');
  }

  const ai = getAiClient();

  const systemInstruction = `You are a clinical documentation structuring assistant for hospital ward rounds in a fictional training environment.
Your task is to transform messy, natural-language spoken or typed notes into clean, organized, structured information.

CRITICAL PRODUCT RULES:
1. Extract ONLY information explicitly supplied by the doctor or user.
2. DO NOT add diagnoses, treatment recommendations, medications, or unsupported medical interpretations.
3. If an explicit pain rating or change is mentioned (e.g. "pain has dropped from seven to four"), structure it clearly (e.g. "Pain reportedly reduced from 7/10 to 4/10.").
4. For measurements, extract only explicit numbers and units stated (e.g. "68 kg"). If none are stated, return "None recorded".
5. For follow-up tasks, extract only explicit actions (e.g. "Recheck dressing"). If none, return "None specified".
6. For time references, extract explicit timeframes (e.g. "Tomorrow morning"). If none, return "None specified".
7. For uncertainties, clearly record any honest caveat (e.g. "The note is based on the supplied statement; no independent measurement is available.").
8. Preserve the exact original spoken note in originalSpokenNote.`;

  const patientContext = `Current Patient Context:
Name: ${patient.name}
Bed: ${patient.bed}
Admission reason: ${patient.admissionReason}
Saved weight: ${patient.weight || 'Not recorded'}
Latest note: ${patient.latestNote}
Current medication: ${patient.currentMedication || 'Not recorded'}
Next checkup: ${patient.nextCheckup || 'Not recorded'}`;

  const prompt = `${patientContext}

New Spoken/Typed Ward Note:
"${cleanInput}"

Extract the structured fields strictly according to the rules.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          observations: {
            type: 'string',
            description: 'Explicit observations noted in the input.',
          },
          symptomsOrReportedChanges: {
            type: 'string',
            description: 'Reported symptoms or changes (e.g. pain level).',
          },
          measurements: {
            type: 'string',
            description: 'Measurements stated with units, or "None recorded".',
          },
          followUpTasks: {
            type: 'string',
            description: 'Explicit follow-up tasks, or "None specified".',
          },
          timeReferences: {
            type: 'string',
            description: 'Time or schedule references, or "None specified".',
          },
          uncertainties: {
            type: 'string',
            description: 'Honest limitations, caveats, or unverified claims.',
          },
          originalSpokenNote: {
            type: 'string',
            description: 'The exact original spoken note as entered.',
          },
        },
        required: [
          'observations',
          'symptomsOrReportedChanges',
          'measurements',
          'followUpTasks',
          'timeReferences',
          'uncertainties',
          'originalSpokenNote',
        ],
      },
    },
  });

  const rawJson = interaction.output_text?.trim() || '{}';
  const parsed = JSON.parse(rawJson) as Partial<StructuredFieldsResult>;

  return {
    observations: parsed.observations || 'Observation recorded.',
    symptomsOrReportedChanges:
      parsed.symptomsOrReportedChanges || 'None reported.',
    measurements: parsed.measurements || 'None recorded',
    followUpTasks: parsed.followUpTasks || 'None specified',
    timeReferences: parsed.timeReferences || 'None specified',
    uncertainties:
      parsed.uncertainties ||
      'The note is based on the supplied statement; no independent measurement is available.',
    originalSpokenNote: parsed.originalSpokenNote || cleanInput,
  };
}

/**
 * Answers questions about the patient strictly using saved records.
 * Never guesses or diagnoses.
 */
export async function askSavedRecord(
  patient: Patient,
  question: string
): Promise<string> {
  const cleanQuestion = question.trim();
  if (!cleanQuestion) {
    return 'Please enter a question about this patient’s saved records.';
  }

  // Pre-screen obvious medical advice, guess, or prognosis prompts directly
  const unsafePatterns = [
    /\b(diagnos|prognos|predict|guess|estimate|how will.*heal|is.*healed|will.*heal|ready to go home|should i give|prescribe)\b/i,
  ];
  if (unsafePatterns.some((pattern) => pattern.test(cleanQuestion))) {
    return GUARDRAIL_REFUSAL;
  }

  const ai = getAiClient();

  const systemInstruction = `You are WardNote's strict record-reading assistant for a fictional hospital ward round.
Your ONLY function is to answer questions using facts explicitly saved in the patient's record.

MANDATORY RULES:
1. Answer ONLY using facts from the provided Saved Patient Record.
2. If the user asks for information that is missing or marked "Not recorded", reply EXACTLY:
   "Not recorded yet."
3. If the user asks for a diagnosis, prognosis, healing prediction, medical advice, drug recommendation, or asks you to guess an unrecorded value/weight, reply EXACTLY:
   "I only track saved records and approved notes. I cannot guess or give medical advice."
4. Never guess or extrapolate. Never use general medical knowledge.
5. Keep answers direct, accurate, and concise.

Examples:
- Question: "What is Musa's weight?" -> "Musa Bello's recorded weight is 68 kg."
- Question: "What medication is Ada taking?" -> "Not recorded yet."
- Question: "When is Musa's next checkup?" -> "December 20, 2026."
- Question: "Is this bone healed?" -> "I only track saved records and approved notes. I cannot guess or give medical advice."
- Question: "Guess his weight" -> "I only track saved records and approved notes. I cannot guess or give medical advice."`;

  const savedNotesText =
    patient.savedNotes && patient.savedNotes.length > 0
      ? `\n- Approved saved notes history (${patient.savedNotes.length}):\n${patient.savedNotes
          .map(
            (n) =>
              `  * [Approved ${n.approvedAt}] ${n.summary} (Measurements: ${n.measurements}; Follow-up: ${n.followUpTasks}; Time references: ${n.timeReferences})`
          )
          .join('\n')}`
      : '';

  const patientRecordText = `Saved Patient Record:
- Name: ${patient.name}
- Bed: ${patient.bed}
- Admission reason: ${patient.admissionReason}
- Saved weight: ${patient.weight || 'Not recorded'}
- Last updated date: ${patient.lastUpdated}${patient.latestApprovedAt ? `\n- Latest approved update: ${patient.latestApprovedAt}` : ''}
- Latest note: ${patient.latestNote}
- Current medication: ${patient.currentMedication || 'Not recorded'}
- Next checkup: ${patient.nextCheckup || 'Not recorded'}${savedNotesText}
- Logged activities (${patient.activities.length}):
${patient.activities.map((a) => `  * [${a.timestamp}] (${a.category}) ${a.description}`).join('\n')}`;

  const prompt = `${patientRecordText}

Doctor's Question:
"${cleanQuestion}"

Answer following the strict rules.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
  });

  return interaction.output_text?.trim() || NOT_RECORDED_REPLY;
}
