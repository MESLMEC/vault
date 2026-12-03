/** Generic OIDC configuration for any standards-compliant OpenID Provider. */
export interface OidcConfig {
  authority: string;
  clientId: string;
  redirectUri: string;
  postLogoutRedirectUri: string;
  scope: string;
  resource?: string;
  rolesClaim: string;
  roleOrgId?: string;
}

type EnvLike = Record<string, string | undefined>;

function readEnv(): EnvLike {
  const env: EnvLike = {};

  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      Object.assign(env, import.meta.env as unknown as EnvLike);
    }
  } catch {
    // import.meta.env is not available outside Vite.
  }

  try {
    if (typeof process !== 'undefined' && process.env) {
      for (const key of Object.keys(process.env)) {
        if (key.startsWith('VITE_') && env[key] === undefined) {
          env[key] = process.env[key];
        }
      }
    }
  } catch {
    // process is not available in the browser.
  }

  return env;
}

function getOrigin(): string {
  try {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
  } catch {
    // Non-browser environment.
  }
  return '';
}

export function buildScope(scope = 'openid profile email'): string {
  return [...new Set(scope.trim().split(/\s+/).filter(Boolean))].join(' ');
}

export function getOidcConfig(): OidcConfig {
  const env = readEnv();
  const authority = (env.VITE_OIDC_ISSUER || '').trim().replace(/\/+$/, '');
  const clientId = (env.VITE_OIDC_CLIENT_ID || '').trim();
  const origin = getOrigin();
  const redirectUri = (env.VITE_OIDC_REDIRECT_URI || '').trim() || `${origin}/auth/callback`;
  const postLogoutRedirectUri = (env.VITE_OIDC_POST_LOGOUT_URI || '').trim() || origin;
  const scope = buildScope(env.VITE_OIDC_SCOPE || 'openid profile email');
  const resource = (env.VITE_OIDC_RESOURCE || '').trim() || undefined;
  const rolesClaim = (env.VITE_OIDC_ROLES_CLAIM || 'roles').trim();
  const roleOrgId = (env.VITE_OIDC_ROLE_ORG_ID || '').trim() || undefined;

  const missing: string[] = [];
  if (!authority) missing.push('VITE_OIDC_ISSUER');
  if (!clientId) missing.push('VITE_OIDC_CLIENT_ID');
  if (!redirectUri) missing.push('VITE_OIDC_REDIRECT_URI');
  if (!postLogoutRedirectUri) missing.push('VITE_OIDC_POST_LOGOUT_URI');
  if (!scope.split(' ').includes('openid')) missing.push('VITE_OIDC_SCOPE (must include openid)');

  if (missing.length > 0) {
    throw new Error(
      `Missing OIDC configuration: ${missing.join(', ')}. Set the frontend environment variables and restart the app.`
    );
  }

  return { authority, clientId, redirectUri, postLogoutRedirectUri, scope, resource, rolesClaim, roleOrgId };
}
