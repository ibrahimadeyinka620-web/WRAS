import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, X, AlertCircle } from 'lucide-react';
import type {
  ExplicitMetricUpdates,
  Patient,
  StructuredNoteDraft,
} from '../types/patient';
import { requestStructuredNote } from '../services/aiService';
import { StructuredDraftPreview } from './StructuredDraftPreview';
import { WorkflowStepper } from './WorkflowStepper';

interface AddSpokenNoteSectionProps {
  patient: Patient;
  draft: StructuredNoteDraft | null;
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

// Browser Web Speech Recognition interface helpers
interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      [index: number]: SpeechRecognitionResultLike;
      isFinal?: boolean;
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function AddSpokenNoteSection({
  patient,
  draft,
  onDraftCreated,
  onSaveDraftEdit,
  onApproveDraft,
  onDiscardDraft,
  onUndoApproval,
  onClearDraftPreview,
}: AddSpokenNoteSectionProps) {
  const [noteText, setNoteText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore teardown error
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setNoteText('');
    setMicStatus(null);
    setMicError(null);
    setProcessError(null);
  }, [patient.id]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore unmount teardown error
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  function startRecording() {
    setMicError(null);
    setMicStatus(null);
    setProcessError(null);

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setMicError('Speech recognition is not supported in this browser. Please use the text input below.');
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = true;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          if (item && item[0]) {
            transcript += item[0].transcript + ' ';
          }
        }
        const cleaned = transcript.trim();
        if (cleaned) {
          setNoteText(cleaned);
          setMicStatus('Speech recognized. You can edit the text directly.');
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsRecording(false);
        recognitionRef.current = null;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError('Microphone permission was denied. You can still type your note below.');
        } else if (event.error === 'no-speech') {
          setMicStatus('No speech detected. Try speaking again or type your note.');
        } else {
          setMicError(`Voice error (${event.error}). Please use the text input.`);
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsRecording(true);
      setMicStatus('Recording in progress… speak naturally.');
      recognition.start();
    } catch {
      setIsRecording(false);
      recognitionRef.current = null;
      setMicError('Could not access microphone. Please type your note below.');
    }
  }

  function stopRecording() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
    setMicStatus('Recording stopped. Review or edit your note before processing.');
  }

  function handleClear() {
    stopRecording();
    setNoteText('');
    setMicStatus(null);
    setMicError(null);
    setProcessError(null);
  }

  async function handleProcessNote() {
    const trimmed = noteText.trim() || draft?.originalSpokenNote.trim() || '';
    if (!trimmed) {
      setProcessError('Please speak or type a note before clicking Process Note.');
      return;
    }

    stopRecording();
    setIsProcessing(true);
    setProcessError(null);

    try {
      const newDraft = await requestStructuredNote(patient, trimmed);
      onDraftCreated(newDraft);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to structure note.';
      setProcessError(msg);
    } finally {
      setIsProcessing(false);
    }
  }

  function handleStartNewNote() {
    onClearDraftPreview();
    setNoteText('');
    setMicStatus(null);
    setMicError(null);
    setProcessError(null);
  }

  const exampleInput =
    `${patient.name.split(' ')[0]} says the pain has dropped from seven to four. We should recheck the dressing tomorrow morning.`;

  return (
    <section
      aria-labelledby="add-spoken-note-heading"
      className="bg-surface rounded-2xl border border-line p-5 sm:p-7 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-3 border-b border-line">
        <div>
          <h2
            id="add-spoken-note-heading"
            className="text-xl font-bold text-ink tracking-tight flex items-center gap-2"
          >
            <Mic className="w-5 h-5 text-teal-600" aria-hidden="true" />
            <span>Add Spoken Note</span>
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Dictate or type ward-round notes naturally. AI creates a pending draft — nothing is saved until you click Approve &amp; Save.
          </p>
        </div>
        <span className="text-xs text-ink-muted">
          Active Patient: <strong className="text-ink">{patient.name}</strong> ({patient.bed})
        </span>
      </div>

      {/* Show step 1 workflow indicator before a draft exists */}
      {!draft && noteText.trim().length > 0 && (
        <WorkflowStepper currentStep={1} status="DRAFTING" />
      )}

      {/* Voice Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-surface-subtle/80 p-3 rounded-xl border border-line">
        <div className="flex items-center gap-2">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              aria-label="Start recording spoken note"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              <span>Start Recording</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              aria-label="Stop recording spoken note"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-2xs transition-colors animate-pulse"
            >
              <MicOff className="w-4 h-4" aria-hidden="true" />
              <span>Stop Recording</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClear}
            disabled={!noteText && !isRecording}
            aria-label="Clear spoken note input"
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface hover:bg-surface-subtle text-slate-700 border border-line font-medium text-xs sm:text-sm flex items-center gap-1.5 transition-colors disabled:opacity-40"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Input</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleProcessNote}
          disabled={isProcessing || !noteText.trim()}
          aria-label="Process Note with AI"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs transition-colors disabled:opacity-40"
        >
          <Sparkles
            className={`w-4 h-4 text-teal-400 ${isProcessing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isProcessing ? 'Structuring Note…' : 'Process Note'}</span>
        </button>
      </div>

      {isRecording && (
        <div className="flex items-center gap-2 text-xs font-semibold text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
          <span>Recording is active. Speak into your microphone clearly.</span>
        </div>
      )}

      {micStatus && !isRecording && (
        <p className="text-xs text-teal-800 bg-teal-50/80 p-2 rounded-lg border border-teal-200/50">
          {micStatus}
        </p>
      )}

      {micError && (
        <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{micError}</span>
        </div>
      )}

      {processError && (
        <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 p-2.5 rounded-lg border border-red-200">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{processError}</span>
        </div>
      )}

      {/* Text Input Fallback */}
      <div className="space-y-1.5">
        <label
          htmlFor="spoken-note-textarea"
          className="block text-xs font-semibold text-ink-muted uppercase tracking-wider"
        >
          Spoken / Typed Ward Note
        </label>
        <textarea
          id="spoken-note-textarea"
          rows={4}
          value={noteText}
          onChange={(e) => {
            setNoteText(e.target.value);
            if (processError) setProcessError(null);
          }}
          placeholder={`Speak with microphone or type your ward round note here… (e.g. ${patient.name.split(' ')[0]} says the pain has dropped from seven to four. We should recheck the dressing tomorrow morning.)`}
          className="w-full p-3.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-teal-600 focus:outline-none leading-relaxed shadow-2xs"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11px] text-ink-muted">
            Editable text input fallback is always available for manual typing or voice corrections.
          </p>
          <button
            type="button"
            onClick={() => setNoteText(exampleInput)}
            className="text-[11px] font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-2"
          >
            Insert example note
          </button>
        </div>
      </div>

      {/* Pending Review / Approved / Undone Structured Preview */}
      {draft && (
        <StructuredDraftPreview
          patient={patient}
          draft={draft}
          onSaveEdit={onSaveDraftEdit}
          onApproveDraft={onApproveDraft}
          onDiscardDraft={onDiscardDraft}
          onUndoApproval={onUndoApproval}
          onStartNewNote={handleStartNewNote}
          onProcessAgain={handleProcessNote}
          isProcessing={isProcessing}
        />
      )}
    </section>
  );
}
