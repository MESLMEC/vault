import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Server,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Globe,
  User as UserIcon,
  Clock,
} from 'lucide-react';
import { useAuth } from 'react-oidc-context';
import { api } from '../../services/api';
import { authStorage } from '../../services/backendApi';
import { listAccessTokenRoles } from '../../auth/roles';
import { getOidcConfig } from '../../auth/oidcConfig';
import { SettleModal } from '../ui/SettleModal';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthChange: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthChange,
}) => {
  const auth = useAuth();
  const [backendHealth, setBackendHealth] = useState<{ online: boolean; authenticated: boolean }>({
    online: false,
    authenticated: false,
  });
  const [apiUrl, setApiUrl] = useState(authStorage.getBaseUrl());
  const [isEditingUrl, setIsEditingUrl] = useState(false);

  const checkStatus = async () => {
    try {
      const status = await api.auth.checkBackendHealth();
      setBackendHealth(status);
    } catch {
      setBackendHealth({ online: false, authenticated: false });
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkStatus();
      setApiUrl(authStorage.getBaseUrl());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const profile = auth.user?.profile;
  const displayName = String(
    profile?.name || profile?.preferred_username || profile?.email || 'Signed in'
  );
  const email = String(profile?.email || '');
  const oidcConfig = getOidcConfig();
  const roles = listAccessTokenRoles(auth.user?.access_token, oidcConfig.rolesClaim, oidcConfig.roleOrgId);
  const expiresAt = auth.user?.expires_at
    ? new Date(auth.user.expires_at * 1000).toLocaleString()
    : 'Unknown';

  const handleSignOut = async () => {
    await api.auth.signOut();
    onAuthChange();
    onClose();
  };

  return (
    <SettleModal
      open={isOpen}
      onClose={onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-zinc-900 dark:text-zinc-100" />
          <span>Session & Backend</span>
        </div>
      }
    >
      {/* Server & Connectivity Status */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium text-zinc-600 dark:text-zinc-400">
            <Server className="h-4 w-4" /> FastAPI Backend:
          </span>
          {backendHealth.online ? (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Online
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-3.5 w-3.5" /> Offline
            </span>
          )}
        </div>
        <div className="space-y-1.5 pt-1 border-t border-zinc-200/50 dark:border-zinc-800/50">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-zinc-600 dark:text-zinc-400">
              <Globe className="h-4 w-4" /> API Endpoint:
            </span>
            <button
              type="button"
              onClick={() => setIsEditingUrl(!isEditingUrl)}
              className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {isEditingUrl ? 'Cancel' : 'Configure'}
            </button>
          </div>
          {isEditingUrl ? (
            <div className="space-y-2 mt-1.5 p-2 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://127.0.0.1:8000 or leave blank for relative proxy"
                className="w-full text-xs font-mono px-2.5 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-400"
              />
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setApiUrl('http://127.0.0.1:8000')}
                    className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors"
                  >
                    Port 8000
                  </button>
                  <button
                    type="button"
                    onClick={() => setApiUrl('')}
                    className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors"
                  >
                    Vite Proxy (/api)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    authStorage.setBaseUrl(apiUrl);
                    setIsEditingUrl(false);
                    await checkStatus();
                    onAuthChange();
                  }}
                  className="px-2.5 py-1 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold hover:opacity-90 transition-opacity"
                >
                  Save & Test
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span
                className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400 truncate max-w-[280px]"
                title={authStorage.getBaseUrl() || 'Relative path (Vite proxy / same origin)'}
              >
                {authStorage.getBaseUrl() || 'Relative (/api) → Vite proxy to http://127.0.0.1:8000'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* OIDC Session */}
      <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <UserIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-300 truncate">
              {displayName}
            </div>
            {email && (
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                {email}
              </div>
            )}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {roles.length > 0 ? (
                roles.map((role) => (
                  <span
                    key={role}
                    className="rounded bg-emerald-600/10 border border-emerald-600/20 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wide text-emerald-700 dark:text-emerald-400"
                  >
                    {role}
                  </span>
                ))
              ) : (
                <span className="text-[10px] text-amber-700 dark:text-amber-400">
                  Role claim unavailable
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <div className="flex items-center gap-1.5 pt-2 border-t border-emerald-200/50 dark:border-emerald-800/30 text-[10px] text-emerald-700 dark:text-emerald-400">
          <Clock className="h-3 w-3 shrink-0" />
          <span>Access token expires: {expiresAt}</span>
        </div>
      </div>

      <div className="flex justify-end pt-3 mt-4 border-t border-zinc-100 dark:border-zinc-800">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          Close
        </button>
      </div>
    </SettleModal>
  );
};
