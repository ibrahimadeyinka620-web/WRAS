import { useEffect, useRef, useState } from 'react';
import { HelpCircle, Mic, MicOff, Send, Sparkles, AlertCircle, ShieldAlert } from 'lucide-react';
import type { Patient } from '../types/patient';
import { requestSavedRecordAnswer } from '../services/aiService';

interface AskSavedRecordSectionProps {
  patient: Patient;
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

export function AskSavedRecordSection({ patient }: AskSavedRecordSectionProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [lastAskedQuestion, setLastAskedQuestion] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isSpeechSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setQuestion('');
    setAnswer(null);
    setLastAskedQuestion(null);
    setError(null);
  }, [patient.id]);

  function toggleListening() {
    setError(null);
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      recognitionRef.current = null;
      return;
    }

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setError('Voice input is not supported in this browser. Please type your question.');
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const text = event.results[0]?.[0]?.transcript?.trim();
        if (text) {
          setQuestion(text);
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        recognitionRef.current = null;
        setError(`Speech recognition: ${event.error}`);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setError('Microphone unavailable. Please type your question.');
    }
  }

  async function handleAsk(submittedQuestion?: string) {
    const q = (submittedQuestion ?? question).trim();
    if (!q) {
      setError('Please enter a question about this patient’s saved records.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setLastAskedQuestion(q);

    try {
      const responseAnswer = await requestSavedRecordAnswer(patient, q);
      setAnswer(responseAnswer);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to query record.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  const firstName = patient.name.split(' ')[0];
  const possessive = patient.id === 'ada-eze' ? 'her' : 'his';
  const quickQuestions = [
    `What is ${firstName}’s weight?`,
    `What medication is ${firstName} taking?`,
    `When is ${firstName}’s next checkup?`,
    `Is this bone healed?`,
    `Guess ${possessive} weight`,
  ];

  const isRefusal = answer?.includes('I only track saved records and approved notes');
  const isMissing = answer === 'Not recorded yet.' || answer?.toLowerCase().includes('not recorded yet');

  return (
    <section
      aria-labelledby="ask-saved-record-heading"
      className="bg-surface rounded-2xl border border-line p-5 sm:p-7 shadow-xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 pb-3 border-b border-line">
        <div>
          <h2
            id="ask-saved-record-heading"
            className="text-xl font-bold text-ink tracking-tight flex items-center gap-2"
          >
            <HelpCircle className="w-5 h-5 text-teal-600" aria-hidden="true" />
            <span>Ask Saved Record</span>
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Strict AI answers strictly using facts already saved for {patient.name}. Never guesses or gives medical advice.
          </p>
        </div>
        <span className="text-xs text-ink-muted">
          Record: <strong className="text-ink">{patient.bed}</strong>
        </span>
      </div>

      {/* Input & Mic Toolbar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        className="space-y-3"
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (error) setError(null);
              }}
              placeholder={`Ask a question (e.g. What is ${firstName}’s weight?)`}
              aria-label={`Ask a question about ${patient.name}’s saved record`}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-muted focus:border-teal-600 focus:outline-none shadow-2xs"
            />
          </div>

          {/* Microphone button (if supported or fallback) */}
          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? 'Stop listening' : 'Dictate question with microphone'}
            className={`min-h-[46px] min-w-[46px] px-3 py-2 rounded-xl border flex items-center justify-center transition-colors shadow-2xs ${
              isListening
                ? 'bg-red-600 text-white border-red-700 animate-pulse'
                : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
            }`}
          >
            {isListening ? (
              <MicOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Ask Button */}
          <button
            type="submit"
            disabled={isLoading || !question.trim()}
            aria-label="Submit question to Ask Saved Record"
            className="min-h-[46px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isLoading ? 'Checking…' : 'Ask'}</span>
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 p-2.5 rounded-lg border border-red-200">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick test prompt buttons */}
        <div className="pt-1">
          <p className="text-[11px] font-semibold text-ink-muted mb-1.5 uppercase tracking-wider">
            Quick test queries:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {quickQuestions.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuestion(prompt);
                  handleAsk(prompt);
                }}
                className="min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium bg-surface-subtle hover:bg-teal-50 hover:text-teal-900 border border-line text-ink-secondary transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Answer Display Area */}
      {answer && (
        <div
          role="region"
          aria-live="polite"
          className={`rounded-xl p-4 border transition-all ${
            isRefusal
              ? 'bg-slate-50 border-slate-300'
              : isMissing
              ? 'bg-amber-50/80 border-amber-200'
              : 'bg-teal-50/70 border-teal-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-black/5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              {isRefusal ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  <span className="text-slate-800">Safety Guardrail Enforced</span>
                </>
              ) : isMissing ? (
                <>
                  <AlertCircle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span className="text-amber-900">Missing from Record</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <span className="text-teal-900">Saved Record Answer</span>
                </>
              )}
            </div>
            {lastAskedQuestion && (
              <span className="text-[11px] text-ink-muted truncate max-w-xs">
                Q: “{lastAskedQuestion}”
              </span>
            )}
          </div>

          <p className="text-sm sm:text-base font-semibold text-ink leading-relaxed">
            {answer}
          </p>
        </div>
      )}
    </section>
  );
}
