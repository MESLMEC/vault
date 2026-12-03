/**
 * Synchronous read of the oidc-client-ts user from localStorage.
 *
 * The service layer (api.ts) uses synchronous token checks to decide whether to
 * call the backend or fall back to the local engine. The OIDC client stores the
 * user asynchronously, so this module mirrors the same storage entry for those
 * synchronous checks. Never use this for authorization decisions.
 */

const USER_STORAGE_PREFIX = 'oidc.user:';

export interface StoredOidcUser {
  access_token?: string;
  id_token?: string;
  refresh_token?: string;
  expires_at?: number;
  profile?: Record<string, unknown>;
  [key: string]: unknown;
}

export function getStoredOidcUser(): StoredOidcUser | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(USER_STORAGE_PREFIX)) {
        continue;
      }

      const raw = localStorage.getItem(key);
      if (!raw) {
        continue;
      }

      const parsed = JSON.parse(raw) as StoredOidcUser;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Corrupt storage or unavailable localStorage.
  }

  return null;
}

export function getStoredOidcAccessToken(): string | null {
  const user = getStoredOidcUser();
  if (typeof user?.access_token !== 'string' || !user.access_token) {
    return null;
  }

  // Treat an expired token as absent. The live session path (getAccessToken)
  // attempts a refresh before this fallback is used.
  if (typeof user.expires_at === 'number' && user.expires_at * 1000 <= Date.now()) {
    return null;
  }

  return user.access_token;
}

/**
 * True when an OIDC user entry exists at all, even if its access token has
 * expired. Used to stop the legacy password-login token from resurfacing.
 */
export function hasStoredOidcUser(): boolean {
  return getStoredOidcUser() !== null;
}
