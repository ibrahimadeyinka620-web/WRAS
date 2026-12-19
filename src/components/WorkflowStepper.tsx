import { Check, Circle, RotateCcw, Trash2 } from 'lucide-react';
import type { DraftStatus } from '../types/patient';

interface WorkflowStepperProps {
  currentStep: 1 | 2 | 3 | 4;
  status?: DraftStatus | 'DRAFTING';
}

const STEPS = [
  { number: 1, label: 'Note captured' },
  { number: 2, label: 'AI structured' },
  { number: 3, label: 'Doctor reviewed' },
  { number: 4, label: 'Approved and saved' },
] as const;

export function WorkflowStepper({
  currentStep,
  status = 'PENDING REVIEW — NOT SAVED',
}: WorkflowStepperProps) {
  const isUndone = status === 'UNDONE';
  const isDiscarded = status === 'DISCARDED DRAFT';
  const isApproved = status === 'APPROVED AND SAVED';

  return (
    <div
      aria-label="Ward note review workflow"
      className={`rounded-xl border px-3.5 py-3 ${
        isApproved
          ? 'bg-emerald-50/70 border-emerald-200'
          : isUndone
          ? 'bg-slate-50 border-slate-300'
          : isDiscarded
          ? 'bg-red-50/60 border-red-200'
          : 'bg-white/90 border-line'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Workflow Status
        </span>
        {isUndone && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Undone transaction
          </span>
        )}
        {isDiscarded && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
            <Trash2 className="w-3 h-3" aria-hidden="true" />
            Discarded draft
          </span>
        )}
      </div>

      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((step) => {
          const isCompleted =
            isApproved
              ? true
              : isUndone
              ? step.number < 4
              : step.number < currentStep;
          const isActive =
            !isApproved && !isUndone && !isDiscarded && step.number === currentStep;

          return (
            <li
              key={step.number}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                isCompleted
                  ? isApproved
                    ? 'bg-emerald-100/80 border-emerald-200 text-emerald-950'
                    : 'bg-teal-50 border-teal-200 text-teal-900'
                  : isActive
                  ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                  : 'bg-slate-50/80 border-slate-200/70 text-slate-500'
              }`}
              aria-current={isActive ? 'step' : undefined}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                  isCompleted
                    ? isApproved
                      ? 'bg-emerald-600 text-white'
                      : 'bg-teal-600 text-white'
                    : isActive
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <span className="sr-only">Step </span>
                )}
                {!isCompleted && step.number}
              </span>
              <span className="leading-tight truncate">{step.label}</span>
              {isActive && (
                <Circle className="w-1.5 h-1.5 fill-amber-600 text-amber-600 shrink-0 ml-auto hidden sm:block" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
