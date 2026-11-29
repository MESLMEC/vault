import React, { useState, useEffect } from 'react';
import { Calendar, AlertTriangle, Plus, Loader2, X, RotateCcw } from 'lucide-react';
import { ShutdownState } from '../../lib/db/types';
import { api } from '../../services/api';
import { sundayOnOrBefore, isSunday, formatDate } from '../../lib/utils';
import { SettleModal } from '../ui/SettleModal';

interface ShutdownCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onError: (err: any) => void;
}

export const ShutdownCalendarModal: React.FC<ShutdownCalendarModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onError,
}) => {
  const [shutWeeks, setShutWeeks] = useState<ShutdownState[]>([]);
  const [weekInput, setWeekInput] = useState(sundayOnOrBefore(new Date().toISOString().split('T')[0]));
  const [selectedWeeks, setSelectedWeeks] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [recordedBy] = useState('Treasurer');
  const [error, setError] = useState<{ reason: string; remediation?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [reopeningWeek, setReopeningWeek] = useState<string | null>(null);

  const loadState = async () => {
    try {
      const data = await api.getShutdownState();
      setShutWeeks(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setError(null);
      loadState();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddWeek = () => {
    setError(null);
    if (!weekInput) return;
    if (!isSunday(weekInput)) {
      setError({
        reason: `${weekInput} is not a Sunday.`,
        remediation: 'Shutdown weeks run Sunday to Sunday. Pick a Sunday date.',
      });
      return;
    }
    if (selectedWeeks.includes(weekInput)) {
      setError({
        reason: `${formatDate(weekInput)} is already in the list.`,
      });
      return;
    }
    setSelectedWeeks((prev) => [...prev, weekInput].sort());
  };

  const handleRemoveWeek = (wk: string) => {
    setSelectedWeeks((prev) => prev.filter((w) => w !== wk));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const weeksToSubmit = selectedWeeks.length > 0 ? selectedWeeks : [weekInput];
    const nonSunday = weeksToSubmit.find((w) => !isSunday(w));
    if (nonSunday) {
      setError({
        reason: `${nonSunday} is not a Sunday.`,
        remediation: 'Shutdown weeks run Sunday to Sunday. Pick a Sunday date.',
      });
      return;
    }

    setLoading(true);
    try {
      await api.setShutdown({
        weeks: weeksToSubmit,
        isShutdown: true,
        recordedBy,
        reason: reason.trim(),
      });
      setReason('');
      setSelectedWeeks([]);
      await loadState();
      onSuccess();
    } catch (err: any) {
      setError({
        reason: err?.reason || err?.message || 'Failed to update shutdown weeks.',
        remediation: err?.remediation,
      });
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReopen = async (weekStart: string) => {
    setError(null);
    setReopeningWeek(weekStart);
    try {
      await api.setShutdown({
        weeks: [weekStart],
        isShutdown: false,
        recordedBy,
        reason: 'Reopened',
      });
      await loadState();
      onSuccess();
    } catch (err: any) {
      setError({
        reason: err?.reason || err?.message || 'Failed to reopen shutdown week.',
        remediation: err?.remediation,
      });
      onError(err);
    } finally {
      setReopeningWeek(null);
    }
  };

  return (
    <SettleModal
      open={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-zinc-500" />
          <span>Lab Shutdown & Holiday Weeks (৳0 Weeks)</span>
        </div>
      }
    >

        <p className="mt-2 text-xs text-zinc-500">
          Weeks when the electronics lab is closed cost ৳0 for all members. Member standing calculations automatically skip these weeks.
        </p>

        {/* Error / Refusal Alert */}
        {error && (
          <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 p-3.5 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-1 animate-in fade-in">
            <div className="flex items-center gap-2 font-semibold text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Action Refused</span>
            </div>
            <p className="text-xs leading-relaxed">{error.reason}</p>
            {error.remediation && (
              <p className="text-[11px] text-amber-700 dark:text-amber-400 pt-1 border-t border-amber-200/50 dark:border-amber-800/50">
                <strong>How to proceed: </strong>{error.remediation}
              </p>
            )}
          </div>
        )}

        {/* Form to mark shutdown week */}
        <form onSubmit={handleSubmit} className="mt-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/40 p-4 border border-zinc-100 dark:border-zinc-800 space-y-3">
          <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Schedule Lab Closure
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
              Sunday(s) to Mark Closed
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="date"
                required={selectedWeeks.length === 0}
                value={weekInput}
                onChange={(e) => setWeekInput(e.target.value)}
                className="flex-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
              />
              <button
                type="button"
                onClick={handleAddWeek}
                className="flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
              </button>
            </div>
            {selectedWeeks.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedWeeks.map((wk) => (
                  <span
                    key={wk}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-200/80 dark:bg-zinc-700 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800 dark:text-zinc-100"
                  >
                    {formatDate(wk)}
                    <button
                      type="button"
                      onClick={() => handleRemoveWeek(wk)}
                      className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                      aria-label={`Remove ${wk}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
              Reason / Academic Note
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Midterm Exams, Eid Vacation, Summer Shutdown"
              className="mt-1 w-full rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 rounded bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 className="h-3 w-3 animate-spin shrink-0" /> : <Plus className="h-3 w-3" />}
              <span>
                {loading
                  ? 'Saving...'
                  : selectedWeeks.length > 1
                    ? `Mark ${selectedWeeks.length} Weeks Shutdown`
                    : 'Mark Shutdown'}
              </span>
            </button>
          </div>
        </form>

        {/* List of currently shut weeks in the open tenure */}
        <div className="mt-4">
          <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
            Currently Shut Weeks ({shutWeeks.length})
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
            {shutWeeks.length === 0 ? (
              <div className="text-zinc-400 py-3 text-center italic">No shutdown weeks currently active.</div>
            ) : (
              shutWeeks.map((ev) => (
                <div
                  key={ev.event_id}
                  className="flex items-center justify-between gap-2 rounded bg-zinc-50 dark:bg-zinc-800/50 p-2.5 border border-zinc-100 dark:border-zinc-800"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Week of {formatDate(ev.week_start)}
                    </span>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {ev.reason || 'Lab closure'}
                      {ev.recorded_by ? ` · ${ev.recorded_by}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-mono text-amber-700 dark:text-amber-400">
                      ৳0 Cost
                    </span>
                    <button
                      type="button"
                      disabled={reopeningWeek === ev.week_start}
                      onClick={() => handleReopen(ev.week_start)}
                      title="Reopen this week (undo shutdown)"
                      className="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-50 cursor-pointer"
                    >
                      {reopeningWeek === ev.week_start ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3 w-3" />
                      )}
                      <span>Reopen</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
          >
            Done
          </button>
        </div>
    </SettleModal>
  );
};
