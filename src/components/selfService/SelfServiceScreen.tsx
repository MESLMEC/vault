import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Loader2,
  LogOut,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { MyLoanOut, MyStandingOut, MyTransactionOut } from '../../services/backendApi';
import { api } from '../../services/api';
import { formatTaka } from '../../lib/utils';

interface SelfServiceScreenProps {
  profile?: Record<string, unknown>;
  roles: string[];
  onSignOut: () => void;
}

interface SelfServiceData {
  standing: MyStandingOut;
  transactions: MyTransactionOut[];
  loans: MyLoanOut[];
}

function displayDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function getErrorMessage(error: unknown): string {
  const candidate = error as { status?: number; message?: string; raw?: { code?: string; detail?: string } };
  if (candidate?.raw?.code === 'profile_incomplete') {
    return 'Your identity profile is missing a required name. Contact the campus identity administrator to update it.';
  }
  if (candidate?.status === 403) {
    return 'The API did not accept your finance role from the access token. Ask an administrator to verify the access-token role claim and backend role settings.';
  }
  if (candidate?.status === 503 || candidate?.raw?.code === 'upstream_unavailable') {
    return 'The identity provider is temporarily unavailable. Try again shortly.';
  }
  return candidate?.message || 'Could not load your finance records. Try again shortly.';
}

const cardClass =
  'rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900';

export const SelfServiceScreen: React.FC<SelfServiceScreenProps> = ({
  profile,
  roles,
  onSignOut,
}) => {
  const [data, setData] = useState<SelfServiceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const fullName = [profile?.given_name, profile?.family_name]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join(' ');
  const name = String(profile?.name || fullName || profile?.preferred_username || 'Member');
  const email = String(profile?.email || '');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([api.getMyStanding(), api.getMyTransactions(), api.getMyLoans()])
      .then(([standing, transactions, loans]) => {
        if (active) setData({ standing, transactions, loans });
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const balance = data?.standing.balance ?? 0;
  const due = Math.max(0, -balance);

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="border-b border-zinc-200 bg-white/90 dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
              M
            </div>
            <div className="min-w-0">
              <div className="font-semibold leading-tight">MESL Finance</div>
              <div className="text-xs text-zinc-500">Member self-service</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8 sm:py-10">
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Read-only account
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Hello, {name}</h1>
            {email && <p className="mt-1 text-sm text-zinc-500">{email}</p>}
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </section>

        {error && (
          <section className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Your records could not be loaded</div>
              <p className="mt-1 break-words opacity-90">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="shrink-0 rounded-md px-2 py-1 font-medium hover:bg-rose-100 dark:hover:bg-rose-900/40"
            >
              Retry
            </button>
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={cardClass}>
            <div className="flex items-center justify-between text-sm text-zinc-500">
              <span>Current balance</span>
              <Wallet className="h-4 w-4" />
            </div>
            {loading ? (
              <Loader2 className="mt-4 h-6 w-6 animate-spin text-zinc-400" />
            ) : (
              <div className="mt-3 text-2xl font-semibold tabular-nums">{formatTaka(balance)}</div>
            )}
            <p className="mt-1 text-xs text-zinc-500">
              {balance < 0 ? 'Amount currently due' : balance > 0 ? 'Available member credit' : 'No balance due'}
            </p>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between text-sm text-zinc-500">
              <span>Due</span>
              <ArrowDownLeft className="h-4 w-4" />
            </div>
            {loading ? (
              <Loader2 className="mt-4 h-6 w-6 animate-spin text-zinc-400" />
            ) : (
              <div className="mt-3 text-2xl font-semibold tabular-nums">{formatTaka(due)}</div>
            )}
            <p className="mt-1 text-xs text-zinc-500">{data?.standing.weeks_owed ?? '—'} weeks owed</p>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between text-sm text-zinc-500">
              <span>Weeks overdue</span>
              <Clock3 className="h-4 w-4" />
            </div>
            {loading ? (
              <Loader2 className="mt-4 h-6 w-6 animate-spin text-zinc-400" />
            ) : (
              <div className="mt-3 text-2xl font-semibold tabular-nums">{data?.standing.weeks_overdue ?? '—'}</div>
            )}
            <p className="mt-1 text-xs text-zinc-500">
              Oldest unpaid week: {displayDate(data?.standing.oldest_unpaid_week)}
            </p>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between text-sm text-zinc-500">
              <span>Borrowed items</span>
              <PackageCheck className="h-4 w-4" />
            </div>
            {loading ? (
              <Loader2 className="mt-4 h-6 w-6 animate-spin text-zinc-400" />
            ) : (
              <div className="mt-3 text-2xl font-semibold tabular-nums">{data?.loans.length ?? 0}</div>
            )}
            <p className="mt-1 text-xs text-zinc-500">Items not yet returned</p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-5">
          <div className={`${cardClass} lg:col-span-3`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Fee payments & refunds</h2>
                <p className="mt-1 text-xs text-zinc-500">Only transactions linked to your member account.</p>
              </div>
              <CalendarDays className="h-5 w-5 text-zinc-400" />
            </div>
            {loading ? (
              <div className="flex items-center gap-2 py-10 text-sm text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading transactions…
              </div>
            ) : data?.transactions.length ? (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {data.transactions.map((transaction) => {
                  const refund = transaction.kind === 'expense';
                  return (
                    <div key={transaction.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${refund ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'}`}>
                        {refund ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{refund ? 'Refund received' : 'Weekly fee paid'}</div>
                        <div className="mt-0.5 truncate text-xs text-zinc-500">
                          {displayDate(transaction.occurred_on)}{transaction.note ? ` · ${transaction.note}` : ''}
                        </div>
                      </div>
                      <div className={`shrink-0 text-sm font-semibold tabular-nums ${refund ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
                        {formatTaka(transaction.amount)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-zinc-500">No fee payments or refunds recorded yet.</div>
            )}
          </div>

          <div className={`${cardClass} lg:col-span-2`}>
            <div className="mb-4">
              <h2 className="font-semibold">Items on loan</h2>
              <p className="mt-1 text-xs text-zinc-500">Borrowed equipment awaiting return.</p>
            </div>
            {loading ? (
              <div className="flex items-center gap-2 py-10 text-sm text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading loans…
              </div>
            ) : data?.loans.length ? (
              <div className="space-y-3">
                {data.loans.map((loan) => (
                  <div key={loan.asset_id} className="rounded-xl border border-zinc-100 p-3 dark:border-zinc-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{loan.asset_name}</div>
                        <div className="mt-1 text-xs text-zinc-500">Currently held</div>
                      </div>
                      <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium dark:bg-zinc-800">×{loan.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-zinc-500">No items currently on loan.</div>
            )}
          </div>
        </section>

        <footer className="text-center text-xs text-zinc-500">
          This page is read-only. Contact the treasurer to correct a record.
          {roles.length > 0 && <span className="sr-only">Account roles: {roles.join(', ')}</span>}
        </footer>
      </div>
    </main>
  );
};
