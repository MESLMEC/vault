import React, { useState, useEffect } from 'react';
import { UserCheck, Calendar, Loader2, Link2, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import type { MemberIdentityOut } from '../../services/backendApi';
import { Member, MembershipPeriod, MemberAdjustment } from '../../lib/db/types';
import { formatTaka } from '../../lib/utils';
import { useConfirmation } from '../../context/ConfirmationContext';
import { SettleModal } from '../ui/SettleModal';

interface EditMemberModalProps {
  member: Member | null;
  members: Member[];
  onClose: () => void;
  onSuccess: () => void;
  onError: (err: any) => void;
}

export const EditMemberModal: React.FC<EditMemberModalProps> = ({
  member,
  members,
  onClose,
  onSuccess,
  onError,
}) => {
  const { confirm } = useConfirmation();
  const [name, setName] = useState('');
  const [batch, setBatch] = useState('');
  const [note, setNote] = useState('');
  const [periods, setPeriods] = useState<MembershipPeriod[]>([]);
  const [adjustments, setAdjustments] = useState<MemberAdjustment[]>([]);
  const [identities, setIdentities] = useState<MemberIdentityOut[]>([]);
  const [identityError, setIdentityError] = useState<string | null>(null);
  const [identityLoading, setIdentityLoading] = useState(false);
  const [moveTargetId, setMoveTargetId] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'periods' | 'adjustments' | 'identities'>('details');

  // New period state
  const [newPeriodDate, setNewPeriodDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const loadMemberData = async (memId: number) => {
    setIdentityError(null);
    setIdentityLoading(true);
    try {
      const [pData, aData, identityData] = await Promise.all([
        api.getMemberPeriods(memId),
        api.getMemberAdjustments(memId),
        api.getMemberIdentities(memId),
      ]);
      setPeriods(pData);
      setAdjustments(aData);
      setIdentities(identityData);
    } catch (e) {
      console.error(e);
      setIdentityError('Could not load identity mappings. Retry by closing and reopening this member.');
    } finally {
      setIdentityLoading(false);
    }
  };

  useEffect(() => {
    if (member) {
      setName(member.name);
      setBatch(member.batch || '');
      setNote(member.note || '');
      loadMemberData(member.id);
      setActiveTab('details');
    }
  }, [member]);

  if (!member) return null;

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.editMember(member.id, {
        name: name.trim(),
        batch: batch.trim() || null,
        note: note.trim(),
      });
      onSuccess();
      onClose();
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEndPeriod = async () => {
    const ok = await confirm({
      title: 'End Membership Period',
      description: `End active membership for ${member.name} as of ${endDate}? Dues will freeze on this date.`,
      confirmLabel: 'End Membership',
      variant: 'danger',
    });
    if (!ok) return;

    setLoading(true);
    try {
      await api.endMembership(member.id, endDate);
      await loadMemberData(member.id);
      onSuccess();
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartPeriod = async () => {
    setLoading(true);
    try {
      await api.startMembershipPeriod(member.id, newPeriodDate);
      await loadMemberData(member.id);
      onSuccess();
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMoveIdentity = async (identity: MemberIdentityOut) => {
    const targetId = Number(moveTargetId);
    const target = members.find((candidate) => candidate.id === targetId);
    if (!target) return;

    const ok = await confirm({
      title: 'Move Identity',
      description: `Move this IdP identity from ${member.name} to ${target.name}? Future sign-ins will resolve to the target member.`,
      confirmLabel: 'Move Identity',
      variant: 'danger',
    });
    if (!ok) return;

    setLoading(true);
    try {
      await api.moveMemberIdentity(targetId, identity);
      setMoveTargetId('');
      await loadMemberData(member.id);
      onSuccess();
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMember = async () => {
    const ok = await confirm({
      title: 'Delete Empty Member',
      description: `Delete ${member.name} only if it has no linked identity, membership, ledger, asset, or tenure records? The backend blocks deletion if any references remain.`,
      confirmLabel: 'Delete Member',
      variant: 'danger',
    });
    if (!ok) return;

    setLoading(true);
    try {
      await api.deleteMember(member.id);
      onSuccess();
      onClose();
    } catch (err) {
      onError(err);
    } finally {
      setLoading(false);
    }
  };

  const hasActivePeriod = periods.some((p) => p.end_date === null);

  return (
    <SettleModal
      open={!!member}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-zinc-900 dark:text-zinc-100" />
          <div>
            <div className="font-semibold text-base text-zinc-900 dark:text-zinc-100">
              {member.name}
            </div>
            <div className="text-[11px] text-zinc-500 font-normal">Member #{member.id} • {hasActivePeriod ? 'Active Member' : 'Alumni / Inactive'}</div>
          </div>
        </div>
      }
    >

        {/* Tab Switcher */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`px-3 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 'details'
                ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-700'
            }`}
          >
            Profile Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('periods')}
            className={`px-3 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 'periods'
                ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-700'
            }`}
          >
            Membership Periods ({periods.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('adjustments')}
            className={`px-3 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 'adjustments'
                ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-700'
            }`}
          >
            Adjustments ({adjustments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('identities')}
            className={`px-3 py-2 font-medium border-b-2 transition-colors ${
              activeTab === 'identities'
                ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100'
                : 'border-transparent text-zinc-500 hover:text-zinc-700'
            }`}
          >
            Identities ({identities.length})
          </button>
        </div>

        {/* TAB 1: Profile Details */}
        {activeTab === 'details' && (
          <form onSubmit={handleSaveDetails} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Batch (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 2021-ECE"
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Note / Notes
              </label>
              <textarea
                rows={2}
                placeholder="Special role or circumstances"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-400 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                <span>{loading ? 'Saving...' : 'Update Member Details'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: Membership Periods */}
        {activeTab === 'periods' && (
          <div className="space-y-4">
            <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {periods.length === 0 ? (
                <div className="p-4 text-center text-zinc-400 italic">No periods recorded.</div>
              ) : (
                periods.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-white dark:bg-zinc-900/60">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-zinc-400" />
                      <span className="font-mono text-zinc-700 dark:text-zinc-300">
                        {p.start_date} → {p.end_date || 'Present'}
                      </span>
                    </div>
                    {p.end_date === null ? (
                      <span className="rounded bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200">
                        Active
                      </span>
                    ) : (
                      <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-500">
                        Concluded
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            {hasActivePeriod ? (
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  End Active Membership
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleEndPeriod}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                    <span>{loading ? 'Ending...' : 'End Membership'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Re-activate / Start New Membership Period
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={newPeriodDate}
                    onChange={(e) => setNewPeriodDate(e.target.value)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleStartPeriod}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                    <span>{loading ? 'Starting...' : 'Start Period'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Identity linking and duplicate repair */}
        {activeTab === 'identities' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
              IdP identities use the issuer and stable subject (<code>sub</code>), never email. Move an identity to the keeper member before deleting an empty duplicate.
            </div>
            {identityError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                {identityError}
              </div>
            )}
            <div className="space-y-2">
              {identityError || identityLoading ? (
                <div className="rounded-lg border border-zinc-200 p-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
                  {identityError ? 'Identity list unavailable.' : 'Loading identities…'}
                </div>
              ) : identities.length === 0 ? (
                <div className="rounded-lg border border-zinc-200 p-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
                  No identities linked to this member.
                </div>
              ) : identities.map((identity) => (
                <div key={`${identity.issuer}:${identity.subject}`} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                  <div className="break-all font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                    <div><span className="text-zinc-400">Issuer:</span> {identity.issuer}</div>
                    <div className="mt-1"><span className="text-zinc-400">Subject:</span> {identity.subject}</div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <select
                      value={moveTargetId}
                      onChange={(event) => setMoveTargetId(event.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                      aria-label="Identity destination member"
                    >
                      <option value="">Move to member…</option>
                      {members.filter((candidate) => candidate.id !== member.id).map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>{candidate.name} (#{candidate.id})</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={loading || identityLoading || !!identityError || !moveTargetId}
                      onClick={() => void handleMoveIdentity(identity)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
                      Move
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <p className="max-w-sm text-[11px] text-zinc-500">
                Delete is allowed only when no records reference this member. Backend checks all references and refuses unsafe deletion.
              </p>
              <button
                type="button"
                disabled={loading || identityLoading || !!identityError}
                onClick={() => void handleDeleteMember()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Delete empty member
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: Adjustments History */}
        {activeTab === 'adjustments' && (
          <div className="space-y-3">
            <div className="max-h-60 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {adjustments.length === 0 ? (
                <div className="p-4 text-center text-zinc-400 italic">No adjustments recorded for this member.</div>
              ) : (
                adjustments.map((a) => (
                  <div key={a.id} className="p-3 bg-white dark:bg-zinc-900/60 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-medium capitalize">
                        {a.kind.replace('_', ' ')}
                      </span>
                      <span
                        className={`font-mono font-bold ${
                          a.amount < 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {a.amount > 0 ? `+${formatTaka(a.amount)}` : formatTaka(a.amount)}
                      </span>
                    </div>
                    <div className="text-zinc-600 dark:text-zinc-400 text-[11px]">{a.note}</div>
                    <div className="text-[10px] text-zinc-400">
                      {a.occurred_on} • Recorded by {a.recorded_by}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
    </SettleModal>
  );
};
