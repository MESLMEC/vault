import React from 'react';
import { AlertCircle, Loader2, LogOut, ShieldAlert } from 'lucide-react';

const shellClass =
  'min-h-screen w-full bg-[#050505] text-[#FAFAFA] flex flex-col justify-center items-center p-6 relative overflow-hidden select-none';

export const AuthLoadingScreen: React.FC = () => (
  <div className={shellClass}>
    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-b from-white/[0.04] via-transparent to-transparent rounded-full blur-3xl pointer-events-none" />
    <div className="relative z-10 flex flex-col items-center gap-4">
      <div className="h-11 w-11 rounded-xl bg-[#141414] border border-[#1F1F1F] flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#FAFAFA]" />
      </div>
      <div className="text-center">
        <div className="text-sm font-semibold tracking-tight">Completing sign in</div>
        <div className="text-xs text-[#6B6B6B] mt-1">Verifying your identity-provider session...</div>
      </div>
    </div>
  </div>
);

export const AuthErrorScreen: React.FC<{
  error: Error;
  callbackUri: string;
  onRetry: () => void;
}> = ({ error, callbackUri, onRetry }) => (
  <div className={shellClass}>
    <div className="w-full max-w-md rounded-2xl border border-[#1F1F1F] bg-[#0E0E0E] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative z-10">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center shrink-0">
          <AlertCircle className="h-5 w-5 text-rose-400" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#FAFAFA]">Sign in failed</h2>
          <p className="text-xs text-[#A1A1A1] mt-1 leading-relaxed break-words">
            {error.message || 'The identity provider rejected the authentication response.'}
          </p>
        </div>
      </div>

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="flex-1 rounded-lg bg-[#FAFAFA] text-[#050505] px-3 py-2 text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg border border-[#2E2E2E] px-3 py-2 text-xs font-medium text-[#A1A1A1] hover:text-[#FAFAFA] hover:border-[#3E3E3E] transition-colors"
        >
          Reload
        </button>
      </div>

      <p className="mt-4 text-[10px] text-[#6B6B6B] leading-relaxed">
        If this repeats, confirm the registered redirect URI exactly matches
        {' '}
        <span className="font-mono">{callbackUri}</span>.
      </p>
    </div>
  </div>
);

export const AccessDeniedScreen: React.FC<{
  name?: string;
  email?: string;
  profileHasFinanceRole?: boolean;
  onSignOut: () => void;
}> = ({ name, email, profileHasFinanceRole = false, onSignOut }) => (
  <div className={shellClass}>
    <div className="w-full max-w-md rounded-2xl border border-[#1F1F1F] bg-[#0E0E0E] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative z-10">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
          <ShieldAlert className="h-5 w-5 text-amber-400" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#FAFAFA]">
            {profileHasFinanceRole ? 'Access token role missing' : 'Access denied'}
          </h2>
          <p className="text-xs text-[#A1A1A1] mt-1 leading-relaxed">
            {profileHasFinanceRole
              ? 'A finance role appears in your sign-in profile, but the API authorizes from the access token. Enable role inclusion in access tokens at the identity provider, then sign in again.'
              : 'Your signed-in account has no member or treasurer role in its access token.'}
          </p>
        </div>
      </div>

      {(name || email) && (
        <div className="mt-4 rounded-lg border border-[#1F1F1F] bg-[#141414] p-3 text-xs">
          {name && <div className="font-medium text-[#FAFAFA]">{name}</div>}
          {email && <div className="text-[#6B6B6B] mt-0.5">{email}</div>}
        </div>
      )}

      <button
        type="button"
        onClick={onSignOut}
        className="mt-5 w-full flex items-center justify-center gap-2 rounded-lg border border-[#2E2E2E] px-3 py-2 text-xs font-medium text-[#FAFAFA] hover:bg-[#141414] transition-colors"
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign out
      </button>

      <p className="mt-4 text-[10px] text-[#6B6B6B] leading-relaxed">
        Ask an administrator to review your finance application role with the identity-provider administrator.
      </p>
    </div>
  </div>
);
