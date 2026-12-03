import React, { useState, useEffect } from 'react';
import { useAuth } from 'react-oidc-context';
import { AppShell } from './components/layout/AppShell';
import { EnvelopeCardGrid } from './components/ledger/EnvelopeCardGrid';
import { LedgerTable } from './components/ledger/LedgerTable';
import { TransactionModal } from './components/ledger/TransactionModal';
import { DuesOverviewTable } from './components/dues/DuesOverviewTable';
import { QuickFeeCollectorModal } from './components/dues/QuickFeeCollectorModal';
import { AllocationScreen } from './components/allocation/AllocationScreen';
import { CostCentersScreen } from './components/events/CostCentersScreen';
import { AssetsScreen } from './components/assets/AssetsScreen';
import { ReconciliationScreen } from './components/reconciliation/ReconciliationScreen';
import { HandoverScreen } from './components/handover/HandoverScreen';
import { FinanceDashboard } from './components/dashboard/FinanceDashboard';
import { RefusalModal } from './components/common/RefusalModal';
import { LoginScreen } from './components/auth/LoginScreen';
import {
  AccessDeniedScreen,
  AuthErrorScreen,
  AuthLoadingScreen,
} from './components/auth/AuthStatusScreens';
import { listAccessTokenRoles, listRoles } from './auth/roles';
import { getOidcConfig } from './auth/oidcConfig';
import { SelfServiceScreen } from './components/selfService/SelfServiceScreen';
import { api } from './services/api';
import {
  EnvelopeBalance,
  LedgerEntryView,
  MemberStanding,
  Member,
  Envelope,
  CostCenter,
  CostCenterSummary,
  ReconciliationStatus,
  AllocationContext,
} from './lib/db/types';

export const App: React.FC = () => {
  const auth = useAuth();
  const oidcConfig = getOidcConfig();
  const roles = listAccessTokenRoles(
    auth.user?.access_token,
    oidcConfig.rolesClaim,
    oidcConfig.roleOrgId
  );
  const profileRoles = listRoles(auth.user?.profile, undefined, oidcConfig.rolesClaim, oidcConfig.roleOrgId);
  const isTreasurer = roles.includes('treasurer');
  const isMember = roles.includes('member');
  const [currentView, setCurrentView] = useState('dashboard');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Core data states
  const [envelopes, setEnvelopes] = useState<EnvelopeBalance[]>([]);
  const [entries, setEntries] = useState<LedgerEntryView[]>([]);
  const [standing, setStanding] = useState<MemberStanding[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [costCenterSummaries, setCostCenterSummaries] = useState<CostCenterSummary[]>([]);
  const [recStatus, setRecStatus] = useState<ReconciliationStatus | null>(null);
  const [allocContext, setAllocContext] = useState<AllocationContext | null>(null);

  // Refusal Modal State
  const [refusalState, setRefusalState] = useState<{
    isOpen: boolean;
    title?: string;
    reason: string;
    remediation?: string;
    isServerError?: boolean;
  }>({
    isOpen: false,
    reason: '',
  });

  // Quick Action Modals
  const [quickTxModal, setQuickTxModal] = useState<{
    isOpen: boolean;
    type: 'deposit' | 'expense' | 'transfer';
  }>({
    isOpen: false,
    type: 'deposit',
  });
  const [quickFeeOpen, setQuickFeeOpen] = useState(false);

  const triggerRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleError = (err: any) => {
    console.error('Handled application error:', err);
    const status = err?.status;
    const isServerError = typeof status === 'number' && status >= 500;
    const title = err?.title || (isServerError ? `Backend Server Error (${status})` : 'Action Refused');
    const reason = err?.reason || err?.message || 'An unexpected error occurred.';
    const remediation =
      err?.remediation ||
      (isServerError
        ? 'The backend server failed to complete this transaction. Check backend server logs and try again.'
        : undefined);

    setRefusalState({
      isOpen: true,
      title,
      reason,
      remediation,
      isServerError,
    });
  };

  const loadData = async () => {
    try {
      const [envs, txs, st, mems, ccs, ccSums, rec, ctx] = await Promise.all([
        api.getEnvelopeBalances(),
        api.getEntriesCurrent(),
        api.getDuesOverview(),
        api.getMembers(),
        api.getCostCenters(),
        api.getCostCenterSummary(),
        api.getReconciliationStatus(),
        api.getAllocationContext(),
      ]);
      setEnvelopes(envs);
      setEntries(txs);
      setStanding(st);
      setMembers(mems);
      setCostCenters(ccs);
      setCostCenterSummaries(ccSums);
      setRecStatus(rec);
      setAllocContext(ctx);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (auth.isAuthenticated && isTreasurer) {
      loadData();
    }
  }, [refreshTrigger, auth.isAuthenticated, isTreasurer]);

  const handleLogout = async () => {
    try {
      await api.auth.signOut();
    } finally {
      await auth.removeUser();
      triggerRefresh();
    }
  };

  const handleQuickRecord = (type: 'deposit' | 'expense' | 'fee') => {
    if (type === 'fee') {
      setQuickFeeOpen(true);
    } else {
      setQuickTxModal({ isOpen: true, type });
    }
  };

  if (auth.isLoading) {
    return <AuthLoadingScreen />;
  }

  if (auth.error) {
    return (
      <AuthErrorScreen
        error={auth.error}
        callbackUri={oidcConfig.redirectUri}
        onRetry={() => {
          void auth.signinRedirect();
        }}
      />
    );
  }

  if (!auth.isAuthenticated) {
    return <LoginScreen />;
  }

  if (isMember && !isTreasurer) {
    return (
      <SelfServiceScreen
        profile={auth.user?.profile}
        roles={roles}
        onSignOut={() => {
          void handleLogout();
        }}
      />
    );
  }

  if (!isTreasurer) {
    return (
      <AccessDeniedScreen
        name={String(auth.user?.profile?.name || auth.user?.profile?.preferred_username || '')}
        email={String(auth.user?.profile?.email || '')}
        profileHasFinanceRole={profileRoles.some((role) => role === 'member' || role === 'treasurer')}
        onSignOut={() => {
          void handleLogout();
        }}
      />
    );
  }

  return (
    <>
      <AppShell
        currentView={currentView}
        onNavigate={setCurrentView}
        onQuickRecord={handleQuickRecord}
        refreshTrigger={refreshTrigger}
        onDataChanged={triggerRefresh}
        onLogout={handleLogout}
      >
        {/* Quick Record Transaction Modal */}
      <TransactionModal
        isOpen={quickTxModal.isOpen}
        onClose={() => setQuickTxModal((prev) => ({ ...prev, isOpen: false }))}
        initialType={quickTxModal.type}
        onTransactionSaved={triggerRefresh}
        onError={handleError}
        entries={entries}
      />

      {/* Quick Fee Collection Modal */}
      <QuickFeeCollectorModal
        isOpen={quickFeeOpen}
        onClose={() => setQuickFeeOpen(false)}
        onSuccess={triggerRefresh}
        onError={handleError}
      />

      {/* VIEW 0: Financial Dashboard Section */}
      {currentView === 'dashboard' && (
        <FinanceDashboard
          envelopes={envelopes}
          entries={entries}
          standing={standing}
          costCenters={costCenterSummaries}
          recStatus={recStatus}
          allocContext={allocContext}
          onNavigate={setCurrentView}
          onQuickRecord={handleQuickRecord}
        />
      )}

      {/* VIEW 1: Money & Ledger */}
      {currentView === 'ledger' && (
        <div className="space-y-8">
          <EnvelopeCardGrid
            envelopes={envelopes}
            onEnvelopeCreated={triggerRefresh}
            onError={handleError}
          />
          <LedgerTable
            entries={entries}
            envelopes={envelopes}
            costCenters={costCenters}
            onRefresh={triggerRefresh}
            onError={handleError}
          />
        </div>
      )}

      {/* VIEW 2: Fees & Members */}
      {currentView === 'dues' && (
        <DuesOverviewTable
          standing={standing}
          members={members}
          entries={entries}
          onRefresh={triggerRefresh}
          onError={handleError}
        />
      )}

      {/* VIEW 3: Allocation Sessions */}
      {currentView === 'allocation' && (
        <AllocationScreen onAllocated={triggerRefresh} onError={handleError} />
      )}

      {/* VIEW 4: Events & Cost Centers */}
      {currentView === 'events' && (
        <CostCentersScreen onRefresh={triggerRefresh} onError={handleError} />
      )}

      {/* VIEW 5: Equipment & Assets */}
      {currentView === 'assets' && (
        <AssetsScreen onRefresh={triggerRefresh} onError={handleError} />
      )}

      {/* VIEW 6: Monthly Reconciliation */}
      {currentView === 'reconciliation' && (
        <ReconciliationScreen onRefresh={triggerRefresh} onError={handleError} />
      )}

      {/* VIEW 7: Handover & Tenure */}
      {currentView === 'handover' && (
        <HandoverScreen onRefresh={triggerRefresh} onError={handleError} />
      )}
    </AppShell>

    <RefusalModal
      isOpen={refusalState.isOpen}
      onClose={() => setRefusalState((prev) => ({ ...prev, isOpen: false }))}
      title={refusalState.title}
      reason={refusalState.reason}
      remediation={refusalState.remediation}
      isServerError={refusalState.isServerError}
    />
  </>
  );
};

export default App;
