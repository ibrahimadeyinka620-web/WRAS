import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  ActivityActionType,
  ActivityLogEntry,
  ApprovalTransaction,
  Patient,
} from '../types/patient';
import { filterActivityLog } from '../lib/wardStore';

interface ActivityLogViewProps {
  patients: Patient[];
  activityLog: ActivityLogEntry[];
  transactions: ApprovalTransaction[];
  onSelectPatient: (patientId: string) => void;
  onUndoTransaction: (transactionId: string) => void;
}

const ACTION_FILTERS: Array<{ value: ActivityActionType | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All actions' },
  { value: 'Note approved and saved', label: 'Approved & saved' },
  { value: 'Note edited', label: 'Edited' },
  { value: 'Draft discarded', label: 'Discarded' },
  { value: 'Note undone', label: 'Undone' },
];

function getBadgeClasses(actionType: ActivityActionType, undone?: boolean) {
  if (actionType === 'Note approved and saved') {
    return undone
      ? 'bg-slate-100 text-slate-600 border-slate-300 line-through'
      : 'bg-emerald-50 text-emerald-900 border-emerald-200';
  }
  if (actionType === 'Note edited') {
    return 'bg-sky-50 text-sky-900 border-sky-200';
  }
  if (actionType === 'Draft discarded') {
    return 'bg-red-50 text-red-800 border-red-200';
  }
  if (actionType === 'Note undone') {
    return 'bg-slate-100 text-slate-800 border-slate-300';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export function ActivityLogView({
  patients,
  activityLog,
  transactions,
  onSelectPatient,
  onUndoTransaction,
}: ActivityLogViewProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>('ALL');
  const [selectedAction, setSelectedAction] = useState<ActivityActionType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEntries = filterActivityLog(activityLog, {
    patientId: selectedPatientId,
    actionType: selectedAction,
    searchQuery,
  });

  // Track which transactions can still be undone
  const activeTransactionIds = new Set(
    transactions.filter((t) => !t.undone).map((t) => t.id)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-surface rounded-2xl border border-line p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink tracking-tight">
              Ward-Round Activity Log
            </h1>
            <p className="text-sm text-ink-secondary mt-0.5">
              Newest-first audit history of approved notes, edits, discarded drafts, and undo actions
            </p>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <label htmlFor="activity-search" className="sr-only">
              Search activity log
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="activity-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, patients, IDs…"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-line bg-canvas text-sm text-ink placeholder:text-ink-muted focus:bg-surface focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="activity-patient-filter" className="sr-only">
              Filter by patient
            </label>
            <select
              id="activity-patient-filter"
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-line bg-canvas text-sm text-ink focus:bg-surface focus:border-teal-600 focus:outline-none"
            >
              <option value="ALL">All patients ({patients.length} beds)</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.bed} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="activity-action-filter" className="sr-only">
              Filter by action type
            </label>
            <select
              id="activity-action-filter"
              value={selectedAction}
              onChange={(e) =>
                setSelectedAction(e.target.value as ActivityActionType | 'ALL')
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-line bg-canvas text-sm text-ink focus:bg-surface focus:border-teal-600 focus:outline-none"
            >
              {ACTION_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Activity List */}
      <div className="bg-surface rounded-2xl border border-line shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
            All Ward Events (Newest First)
          </span>
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            {filteredEntries.length} matching events
          </span>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">
            No activity log entries match your current filter.
          </div>
        ) : (
          <ul className="divide-y divide-line" role="list">
            {filteredEntries.map((event) => {
              const canUndo =
                event.actionType === 'Note approved and saved' &&
                !event.undone &&
                Boolean(event.transactionId) &&
                activeTransactionIds.has(event.transactionId!);

              return (
                <li
                  key={event.id}
                  className="p-5 hover:bg-surface-subtle/40 transition-colors space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200/60 font-semibold text-xs tabular-nums">
                        {event.bed}
                      </span>
                      <span className="font-semibold text-sm text-ink">
                        {event.patientName}
                      </span>
                      <span className="text-ink-muted text-xs" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${getBadgeClasses(
                          event.actionType,
                          event.undone
                        )}`}
                      >
                        {event.actionType === 'Note approved and saved' && (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {event.actionType === 'Note edited' && (
                          <Edit3 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {event.actionType === 'Draft discarded' && (
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        )}
                        {event.actionType === 'Note undone' && (
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        )}
                        {event.actionType}
                      </span>
                      {event.undone && (
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-200/70 px-1.5 py-0.5 rounded">
                          Undone
                        </span>
                      )}
                    </div>
                    <time className="text-xs text-ink-muted tabular-nums">
                      {event.timestamp}
                    </time>
                  </div>

                  <p className="text-sm text-slate-800 leading-relaxed font-medium">
                    {event.description}
                  </p>

                  {(event.previousValue || event.newValue) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {event.previousValue && (
                        <div className="bg-surface-subtle rounded-lg p-2.5 border border-line/70">
                          <span className="font-semibold text-slate-500 block">
                            Previous value
                          </span>
                          <span className="text-slate-700">{event.previousValue}</span>
                        </div>
                      )}
                      {event.newValue && (
                        <div className="bg-surface-subtle rounded-lg p-2.5 border border-line/70">
                          <span className="font-semibold text-slate-500 block">
                            New value
                          </span>
                          <span className="text-slate-900 font-medium">
                            {event.newValue}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-mono text-ink-muted">
                      ID: {event.id} · Patient: {event.patientId}
                    </span>

                    <div className="flex items-center gap-2">
                      {canUndo && (
                        <button
                          type="button"
                          onClick={() => onUndoTransaction(event.transactionId!)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Undo</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectPatient(event.patientId)}
                        className="min-h-[36px] px-3 py-1 text-xs font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1.5 rounded-lg hover:bg-teal-50 transition-colors"
                      >
                        <span>Open {event.patientName}’s chart</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
