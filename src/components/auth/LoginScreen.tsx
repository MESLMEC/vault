import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Info, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from 'react-oidc-context';

/**
 * The configured OpenID Provider is the only login path. The SPA never handles
 * passwords or issues tokens; it starts Authorization Code + PKCE.
 */
export const LoginScreen: React.FC = () => {
  const auth = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const error = auth.error?.message ?? null;

  const handleSignIn = async () => {
    setIsRedirecting(true);
    setNotice(null);
    try {
      await auth.signinRedirect();
    } catch (err: any) {
      setIsRedirecting(false);
      setNotice(err?.message || 'Could not start the identity-provider sign-in redirect.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-[#FAFAFA] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden select-none">
      {/* Background radial glow */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-b from-white/[0.04] via-transparent to-transparent rounded-full blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Lab Branding Watermark */}
      <div className="mb-6 flex items-center gap-2.5 z-10">
        <div className="h-8 w-8 rounded-lg bg-[#141414] border border-[#1F1F1F] flex items-center justify-center text-xs font-bold tracking-wider text-[#FAFAFA]">
          M
        </div>
        <span className="text-sm font-semibold tracking-tight text-[#FAFAFA]">
          MESL Vault
        </span>
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#6B6B6B] px-1.5 py-0.5 rounded bg-[#141414] border border-[#1F1F1F]">
          Treasury
        </span>
      </div>

      {/* Floating Notice Banner */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 max-w-md w-full p-3 rounded-xl bg-[#141414] border border-[#2E2E2E] text-xs text-[#EAEAEA] flex items-center gap-2.5 shadow-xl z-20"
          >
            <Info className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="flex-1">{notice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-md relative z-10">
        <div className="w-full mx-auto rounded-2xl border border-[#1F1F1F] bg-[#0E0E0E] p-6 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative overflow-hidden">
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-gradient-to-b from-white/5 to-transparent blur-2xl pointer-events-none"
            aria-hidden="true"
          />

          <div className="flex flex-col items-center text-center mb-6 relative z-10">
            <div className="mb-3.5 w-11 h-11 rounded-xl bg-[#141414] border border-[#1F1F1F] flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#FAFAFA] tracking-tight">
              Sign in to Vault
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1A1] mt-1.5 leading-relaxed max-w-xs">
              Sign in through the campus identity provider. Your finance role
              determines which views are available.
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -6, height: 0 }}
                className="mb-5 overflow-hidden"
              >
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="break-words">{error}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={handleSignIn}
            disabled={isRedirecting}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#FAFAFA] text-[#050505] px-4 py-2.5 text-sm font-semibold hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
          >
            {isRedirecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Redirecting...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Sign in with campus account
              </>
            )}
          </button>

          <div className="mt-6 pt-4 border-t border-[#1F1F1F] text-center">
            <p className="text-[11px] text-[#6B6B6B] leading-relaxed">
              Members can view their own finance records. Treasurer permissions are managed by the backend.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
