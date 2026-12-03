import { UserManager, WebStorageStateStore } from 'oidc-client-ts';
import { getOidcConfig } from './oidcConfig';

const config = getOidcConfig();

if (typeof window === 'undefined') {
  throw new Error('Browser OIDC client requires a browser environment.');
}

/**
 * Generic OIDC Authorization Code + PKCE public client. Discovery metadata
 * comes from the configured issuer; no provider-specific endpoints are used.
 * UserInfo supplies profile fields because access tokens need not carry them.
 * The provider may silently renew according to its supported session policy.
 */
export const userManager = new UserManager({
  authority: config.authority,
  client_id: config.clientId,
  redirect_uri: config.redirectUri,
  post_logout_redirect_uri: config.postLogoutRedirectUri,
  response_type: 'code',
  scope: config.scope,
  ...(config.resource ? { resource: config.resource } : {}),
  automaticSilentRenew: true,
  monitorSession: false,
  loadUserInfo: true,
  includeIdTokenInSilentRenew: true,
  staleStateAgeInSeconds: 60 * 60,
  userStore: new WebStorageStateStore({ store: window.localStorage }),
  stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
});

export async function signIn(): Promise<void> {
  await userManager.signinRedirect();
}

export async function signOut(): Promise<void> {
  const user = await userManager.getUser();
  await userManager.removeUser();

  if (user?.id_token) {
    await userManager.signoutRedirect({ id_token_hint: user.id_token });
  } else {
    await userManager.signoutRedirect();
  }
}

/**
 * Returns a usable access token, attempting a silent renew when the stored one
 * has expired. Returns null when there is no session or renewal fails.
 */
export async function getAccessToken(): Promise<string | null> {
  const user = await userManager.getUser();
  if (!user) {
    return null;
  }

  if (!user.expired && user.access_token) {
    return user.access_token;
  }

  try {
    const renewed = await userManager.signinSilent();
    return renewed?.access_token ?? null;
  } catch {
    return null;
  }
}
