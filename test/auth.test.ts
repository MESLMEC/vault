import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { api } from '../src/services/api';
import { authStorage } from '../src/services/backendApi';
import { buildScope, getOidcConfig } from '../src/auth/oidcConfig';
import { hasRole, hasTreasurerRole, listAccessTokenRoles, listRoles } from '../src/auth/roles';

const OIDC_ENV_KEYS = [
  'VITE_OIDC_ISSUER',
  'VITE_OIDC_CLIENT_ID',
  'VITE_OIDC_REDIRECT_URI',
  'VITE_OIDC_POST_LOGOUT_URI',
  'VITE_OIDC_SCOPE',
  'VITE_OIDC_RESOURCE',
  'VITE_OIDC_ROLES_CLAIM',
  'VITE_OIDC_ROLE_ORG_ID',
] as const;

const originalEnv: Record<string, string | undefined> = {};

describe('Auth Service & generic OIDC configuration', () => {
  beforeEach(() => {
    authStorage.clearToken();
    for (const key of OIDC_ENV_KEYS) originalEnv[key] = process.env[key];
  });

  afterEach(() => {
    for (const key of OIDC_ENV_KEYS) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
  });

  it('reports unauthenticated when no token is present', () => {
    assert.strictEqual(api.auth.isAuthenticated(), false);
  });

  it('never falls back to local simulation for an OIDC session, even in engine mode', async () => {
    const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const originalFetch = globalThis.fetch;
    const values = new Map<string, string>();
    const fakeStorage = {
      get length() { return values.size; },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, String(value)); },
      removeItem: (key: string) => { values.delete(key); },
      clear: () => values.clear(),
    } as Storage;

    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: fakeStorage });
    fakeStorage.setItem('oidc.user:https://identity.example.edu:client', JSON.stringify({
      access_token: 'oidc-access-token',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      profile: {},
    }));
    authStorage.setMode('engine');
    globalThis.fetch = (async () => ({
      ok: false,
      status: 503,
      json: async () => ({ code: 'upstream_unavailable', detail: 'Unavailable' }),
      text: async () => '',
    })) as typeof fetch;

    try {
      assert.strictEqual(authStorage.hasOidcSession(), true);
      assert.strictEqual(api.isBackendMode(), true);
      await assert.rejects(api.getMembers(), (error: any) => error.status === 503);
    } finally {
      globalThis.fetch = originalFetch;
      if (storageDescriptor) Object.defineProperty(globalThis, 'localStorage', storageDescriptor);
      else delete (globalThis as { localStorage?: Storage }).localStorage;
      authStorage.setMode('auto');
    }
  });

  it('requests standard OIDC scopes without provider-specific scopes', () => {
    const scope = buildScope('openid profile email');
    assert.strictEqual(scope, 'openid profile email');
    assert.ok(!scope.toLowerCase().includes('zitadel'));
  });

  it('reads generic OIDC configuration from environment variables', () => {
    process.env.VITE_OIDC_ISSUER = 'https://identity.example.edu/';
    process.env.VITE_OIDC_CLIENT_ID = 'vault-spa';
    process.env.VITE_OIDC_SCOPE = 'openid profile email';
    process.env.VITE_OIDC_RESOURCE = 'https://api.example.edu/finance';
    process.env.VITE_OIDC_ROLES_CLAIM = 'application.roles';
    process.env.VITE_OIDC_ROLE_ORG_ID = 'org-7';
    process.env.VITE_OIDC_REDIRECT_URI = 'https://vault.example.edu/auth/callback';
    process.env.VITE_OIDC_POST_LOGOUT_URI = 'https://vault.example.edu/';

    const config = getOidcConfig();
    assert.strictEqual(config.authority, 'https://identity.example.edu');
    assert.strictEqual(config.clientId, 'vault-spa');
    assert.strictEqual(config.scope, 'openid profile email');
    assert.strictEqual(config.resource, 'https://api.example.edu/finance');
    assert.strictEqual(config.rolesClaim, 'application.roles');
    assert.strictEqual(config.roleOrgId, 'org-7');
    assert.strictEqual(config.redirectUri, 'https://vault.example.edu/auth/callback');
    assert.strictEqual(config.postLogoutRedirectUri, 'https://vault.example.edu/');
  });

  it('uses standard scope and configurable role-claim defaults', () => {
    process.env.VITE_OIDC_ISSUER = 'https://identity.example.edu';
    process.env.VITE_OIDC_CLIENT_ID = 'vault-spa';
    process.env.VITE_OIDC_REDIRECT_URI = 'https://vault.example.edu/auth/callback';
    process.env.VITE_OIDC_POST_LOGOUT_URI = 'https://vault.example.edu/';
    delete process.env.VITE_OIDC_SCOPE;
    delete process.env.VITE_OIDC_RESOURCE;
    delete process.env.VITE_OIDC_ROLES_CLAIM;
    delete process.env.VITE_OIDC_ROLE_ORG_ID;

    const config = getOidcConfig();
    assert.strictEqual(config.scope, 'openid profile email');
    assert.strictEqual(config.resource, undefined);
    assert.strictEqual(config.rolesClaim, 'roles');
  });

  it('reads role arrays and organization-scoped role grants', () => {
    assert.deepStrictEqual(listRoles({ roles: ['member', 'treasurer'] }), ['member', 'treasurer']);
    assert.deepStrictEqual(
      listRoles({ application: { roles: { treasurer: { 'org-7': 'mesl.example' } } } }, undefined, 'application.roles', 'org-7'),
      ['treasurer']
    );
    assert.deepStrictEqual(
      listRoles({ roles: { member: { 'org-7': 'mesl.example' }, treasurer: { 'org-8': 'other.example' } } }, undefined, 'roles', 'org-7'),
      ['member']
    );
    assert.strictEqual(hasRole({ application: { roles: ['member'] } }, 'member', undefined, 'application.roles'), true);
    assert.strictEqual(hasTreasurerRole({ roles: ['treasurer'] }), true);
    assert.strictEqual(hasTreasurerRole({ roles: ['member'] }), false);
  });

  it('reads backend-aligned role hints from the access-token payload only', () => {
    const payload = Buffer.from(JSON.stringify({
      'urn:example:project:roles': { treasurer: { 'org-7': 'mesl.example' } },
    })).toString('base64url');
    const token = `header.${payload}.signature`;
    assert.deepStrictEqual(listAccessTokenRoles(token, 'urn:example:project:roles', 'org-7'), ['treasurer']);
    assert.deepStrictEqual(listAccessTokenRoles(undefined, 'urn:example:project:roles', 'org-7'), []);
  });

  it('returns no roles for absent or malformed claims', () => {
    assert.deepStrictEqual(listRoles(null), []);
    assert.deepStrictEqual(listRoles({ roles: 42 }), []);
    assert.deepStrictEqual(listRoles({}, 'not-a-jwt'), []);
  });
});
