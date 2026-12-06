import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  Check,
  Info,
} from 'lucide-react';
import { Member, MemberStanding, AdjustmentKind } from '../../lib/db/types';
import { api } from '../../services/api';
import { formatTaka, formatDate, toLocalDateStr, cn } from '../../lib/utils';
import { SettleModal } from '../ui/SettleModal';

interface WaiverModalProps {
  member: Member | null;
  standing?: MemberStanding | null;
  onClose: () => void;
  onSuccess: () => void;
  onError: (err: any) => void;
}

type ModalStep = 'input' | 'review';
type EffectDirection = 'add' | 'deduct';

const KIND_LABELS: Record<AdjustmentKind, string> = {
  waiver: 'Waiver',
  credit_donation: 'Credit Donation',
  opening: 'Opening Balance',
  correction: 'Standing Correction',
};

const KIND_HINTS: Record<AdjustmentKind, string> = {
  waiver: 'Forgives member dues by adding credit (+৳). Requires a human reason note.',
  credit_donation: 'Member donates excess advance credit back to the lab (-৳). Note is optional.',
  opening: 'Carries over prior-tenure credit (+৳) or arrears (-৳). Note is optional.',
  correction: 'Fixes a dues/standing mistake by adding (+৳) or deducting (-৳) credit. Requires a note.',
};

function standingStatusLabel(balance: number, weeksOverdue?: number): string {
  if (balance < 0) {
    return weeksOverdue && weeksOverdue > 0
      ? `Arrears (${weeksOverdue} wks overdue)`
      : 'In Arrears';
  }
  if (balance > 0) return 'Advance Credit';
  return 'Settled';
}

export const WaiverModal: React.FC<WaiverModalProps> = ({
  member,
  standing = null,
  onClose,
  onSuccess,
  onError,
}) => {
  const [step, setStep] = useState<ModalStep>('input');
  const [kind, setKind] = useState<AdjustmentKind>('waiver');
  const [direction, setDirection] = useState<EffectDirection>('add');
  const [amount, setAmount] = useState<string>('50');
  const [date, setDate] = useState<string>(() => toLocalDateStr(new Date()));
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<{ reason: string; remediation?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (member) {
      setStep('input');
      setKind('waiver');
      setDirection('add');
      setAmount(
        standing && standing.balance < 0 ? String(Math.abs(standing.balance)) : '50'
      );
      setDate(toLocalDateStr(new Date()));
      setNote('');
      setError(null);
      setLoading(false);
    }
  }, [member?.id]);

  if (!member) return null;

  const isDirectionLocked = kind === 'waiver' || kind === 'credit_donation';
  const effectiveDirection: EffectDirection =
    kind === 'waiver'
      ? 'add'
      : kind === 'credit_donation'
        ? 'deduct'
        : direction;
  const isNoteRequired = kind === 'waiver' || kind === 'correction';

  const rawAmt = parseInt(amount, 10);
  const validRawAmt = !isNaN(rawAmt) && rawAmt > 0 ? rawAmt : 0;
  const finalAmt =
    validRawAmt > 0
      ? effectiveDirection === 'deduct'
        ? -validRawAmt
        : validRawAmt
      : 0;

  const currentCredits = standing?.credits ?? 0;
  const currentBalance = standing?.balance ?? 0;
  const projectedCredits = currentCredits + finalAmt;
  const projectedBalance = currentBalance + finalAmt;

  const recordedBy = api.auth.getUsername();

  const handleKindChange = (nextKind: AdjustmentKind) => {
    setKind(nextKind);
    setError(null);
    if (nextKind === 'waiver') {
      setDirection('add');
    } else if (nextKind === 'credit_donation') {
      setDirection('deduct');
    }
  };

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(rawAmt) || rawAmt <= 0) {
      setError({
        reason: 'Invalid Adjustment Amount',
        remediation: 'Please enter a positive whole taka amount greater than 0.',
      });
      return;
    }
    if (!date) {
      setError({
        reason: 'Date Required',
        remediation: 'Please select the date this adjustment occurred.',
      });
      return;
    }
    if (isNoteRequired && !note.trim()) {
      setError({
        reason: `A human explanation note is required for a ${KIND_LABELS[kind].toLowerCase()}.`,
        remediation: 'Enter a clear reason note before previewing this adjustment.',
      });
      return;
    }
    setError(null);
    setStep('review');
  };

  const handleConfirm = async () => {
    if (finalAmt === 0) return;
    setError(null);
    setLoading(true);
    try {
      await api.addMemberAdjustment({
        memberId: member.id,
        kind,
        amount: finalAmt,
        occurredOn: date,
        recordedBy,
        note: note.trim(),
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError({
        reason: err?.reason || err?.message || 'Failed to record adjustment.',
        remediation: err?.remediation,
      });
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const formattedSignedAmount =
    finalAmt > 0 ? `+${formatTaka(finalAmt)}` : formatTaka(finalAmt);

  return (
    <SettleModal
      open={!!member}
      onClose={onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-zinc-500" />
          <span>
            {step === 'review'
              ? 'Preview & Confirm Adjustment'
              : 'Member Adjustment / Waiver'}
          </span>
        </div>
      }
    >
      <div className="mt-3 text-xs text-zinc-500">
        {step === 'review' ? 'Reviewing' : 'Recording'} adjustment for{' '}
        <strong className="text-zinc-800 dark:text-zinc-200">{member.name}</strong>
        {member.batch ? ` (Batch ${member.batch})` : ''}. Adjustments change member
        credit standing without moving physical money in the lab ledger.
      </div>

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
              <strong>How to proceed: </strong>
              {error.remediation}
            </p>
          )}
        </div>
      )}

      {step === 'input' && (
        <form onSubmit={handlePreview} className="mt-4 space-y-4">
          {/* Current vs Projected Standing Card */}
          {standing && (
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3 border border-zinc-100 dark:border-zinc-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Current Balance:</span>
                <span
                  className={cn(
                    'font-mono font-semibold',
                    currentBalance < 0
                      ? 'text-red-600 dark:text-red-400'
                      : currentBalance > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-700 dark:text-zinc-300'
                  )}
                >
                  {currentBalance > 0 ? `+${formatTaka(currentBalance)}` : formatTaka(currentBalance)}
                  {standing.weeks_overdue > 0 && ` (${standing.weeks_overdue} wks overdue)`}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-zinc-200/60 dark:border-zinc-700/60 pt-1.5">
                <span className="text-zinc-500">Projected After Adjustment:</span>
                <span
                  className={cn(
                    'font-mono font-semibold',
                    projectedBalance < 0
                      ? 'text-red-600 dark:text-red-400'
                      : projectedBalance > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-700 dark:text-zinc-300'
                  )}
                >
                  {projectedBalance > 0
                    ? `+${formatTaka(projectedBalance)}`
                    : formatTaka(projectedBalance)}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Adjustment Type
            </label>
            <select
              value={kind}
              onChange={(e) => handleKindChange(e.target.value as AdjustmentKind)}
              className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
            >
              <option value="waiver">Waiver (Forgive dues / add credit)</option>
              <option value="credit_donation">Credit Donation (Remove excess credit)</option>
              <option value="opening">Opening Balance (Carry-over credit or arrears)</option>
              <option value="correction">Standing Correction (Adjust credit up or down)</option>
            </select>
            <p className="mt-1 text-[11px] text-zinc-500">{KIND_HINTS[kind]}</p>
          </div>

          {/* Direction Toggle for signed kinds (opening & correction) */}
          {!isDirectionLocked && (
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Effect on Member Credit
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDirection('add')}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer',
                    effectiveDirection === 'add'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'
                  )}
                >
                  + Add Credit (+৳)
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('deduct')}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer',
                    effectiveDirection === 'deduct'
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700'
                  )}
                >
                  - Deduct Credit / Arrears (-৳)
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Amount (whole ৳)
              </label>
              <div className="relative mt-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs font-mono text-zinc-400">
                  {effectiveDirection === 'deduct' ? '-৳' : '+৳'}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  value={amount}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setAmount(val);
                  }}
                  onKeyDown={(e) => {
                    if (
                      !/^[0-9]$/.test(e.key) &&
                      ![
                        'Backspace',
                        'Delete',
                        'Tab',
                        'Escape',
                        'Enter',
                        'ArrowLeft',
                        'ArrowRight',
                        'ArrowUp',
                        'ArrowDown',
                        'Home',
                        'End',
                      ].includes(e.key) &&
                      !e.ctrlKey &&
                      !e.metaKey
                    ) {
                      e.preventDefault();
                    }
                  }}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 pl-8 pr-3 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400"
                />
              </div>
              {standing && effectiveDirection === 'add' && standing.balance < 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(String(Math.abs(standing.balance)))}
                  className="mt-1.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 px-2 py-0.5 text-[11px] font-mono hover:bg-amber-200 dark:hover:bg-amber-900/60 cursor-pointer"
                >
                  Waive Full Arrears (৳{Math.abs(standing.balance)})
                </button>
              )}
              {standing && effectiveDirection === 'deduct' && standing.balance > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(String(standing.balance))}
                  className="mt-1.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-[11px] font-mono hover:bg-emerald-200 dark:hover:bg-emerald-900/60 cursor-pointer"
                >
                  Clear Full Credit (৳{standing.balance})
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {isNoteRequired ? 'Reason Note (required)' : 'Reason Note (optional)'}
            </label>
            <input
              type="text"
              required={isNoteRequired}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                kind === 'waiver'
                  ? 'e.g. Waived 2 weeks for representing university at RoboSub'
                  : kind === 'credit_donation'
                    ? 'e.g. Member donated unused credit upon leaving'
                    : kind === 'opening'
                      ? 'e.g. Carried over from previous tenure sheet'
                      : 'e.g. Corrected duplicate entry on dues sheet'
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400"
            />
          </div>

          <div className="mt-6 flex justify-end gap-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 shadow-sm cursor-pointer"
            >
              <span>Preview Adjustment</span>
            </button>
          </div>
        </form>
      )}

      {step === 'review' && (
        <div className="mt-4 space-y-4">
          {/* Append-only Permanence Notice */}
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-400 flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-900 dark:text-zinc-100">
                Permanent Adjustment:{' '}
              </strong>
              Adjustments are append-only and cannot be edited or deleted once recorded. To fix a mistake later, record a new correction adjustment.
            </div>
          </div>

          {/* Adjustment Summary Card */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-white dark:bg-zinc-900">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {KIND_LABELS[kind]}
                </span>
                <span className="text-[11px] text-zinc-500">
                  {finalAmt > 0 ? 'Credit Added' : 'Credit Removed'}
                </span>
              </div>
              <div
                className={cn(
                  'font-mono text-xl font-bold',
                  finalAmt > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                )}
              >
                {formattedSignedAmount}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <span className="text-zinc-400 block text-[11px]">Member</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {member.name}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Occurred On</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {formatDate(date)}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Recorded By</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  {recordedBy}
                </span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[11px]">Cash Movement</span>
                <span className="font-medium text-zinc-600 dark:text-zinc-400">
                  ৳0 (Non-cash adjustment)
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-zinc-400 block text-[11px]">Reason Note</span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {note.trim() || '(No note)'}
                </span>
              </div>
            </div>

            {/* Member Standing Impact Preview */}
            {standing && (
              <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block">
                  Projected Member Standing Effect
                </span>
                <div className="space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-800/40 p-2 rounded">
                    <span className="text-zinc-600 dark:text-zinc-300 font-sans">
                      Total Credits
                    </span>
                    <span className="text-zinc-800 dark:text-zinc-200">
                      {formatTaka(currentCredits)} → {formatTaka(projectedCredits)} (
                      {formattedSignedAmount})
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-800/40 p-2 rounded">
                    <span className="text-zinc-600 dark:text-zinc-300 font-sans">
                      Net Balance
                    </span>
                    <span
                      className={cn(
                        projectedBalance < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      )}
                    >
                      {currentBalance > 0
                        ? `+${formatTaka(currentBalance)}`
                        : formatTaka(currentBalance)}{' '}
                      →{' '}
                      {projectedBalance > 0
                        ? `+${formatTaka(projectedBalance)}`
                        : formatTaka(projectedBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-800/40 p-2 rounded font-sans">
                    <span className="text-zinc-600 dark:text-zinc-300">Status</span>
                    <span className="text-zinc-800 dark:text-zinc-200">
                      {standingStatusLabel(currentBalance, standing.weeks_overdue)} →{' '}
                      <strong>{standingStatusLabel(projectedBalance)}</strong>
                    </span>
                  </div>
                </div>

                {projectedBalance > 0 && finalAmt > 0 && (
                  <div className="flex items-start gap-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 p-2.5 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200">
                    <Info className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
                    <span>
                      This adjustment leaves a positive member credit of{' '}
                      <strong>+{formatTaka(projectedBalance)}</strong>, which increases
                      advance credit held against the General Pool.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions: Back to Edit vs Confirm */}
          <div className="mt-6 flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setError(null);
                setStep('input');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Edit Details</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleConfirm}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Confirm & Record Adjustment</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </SettleModal>
  );
};
