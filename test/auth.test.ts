import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { api } from '../src/services/api';
import { authStorage } from '../src/services/backendApi';
import { buildScope, getOidcConfig } from '../src/auth/oidcConfig';
import { hasRole, hasTreasurerRole, listRoles } from '../src/auth/roles';

const OIDC_ENV_KEYS = [
  'VITE_OIDC_ISSUER',
  'VITE_OIDC_CLIENT_ID',
  'VITE_OIDC_REDIRECT_URI',
  'VITE_OIDC_POST_LOGOUT_URI',
  'VITE_OIDC_SCOPE',
  'VITE_OIDC_RESOURCE',
  'VITE_OIDC_ROLES_CLAIM',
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
    process.env.VITE_OIDC_REDIRECT_URI = 'https://vault.example.edu/auth/callback';
    process.env.VITE_OIDC_POST_LOGOUT_URI = 'https://vault.example.edu/';

    const config = getOidcConfig();
    assert.strictEqual(config.authority, 'https://identity.example.edu');
    assert.strictEqual(config.clientId, 'vault-spa');
    assert.strictEqual(config.scope, 'openid profile email');
    assert.strictEqual(config.resource, 'https://api.example.edu/finance');
    assert.strictEqual(config.rolesClaim, 'application.roles');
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

    const config = getOidcConfig();
    assert.strictEqual(config.scope, 'openid profile email');
    assert.strictEqual(config.resource, undefined);
    assert.strictEqual(config.rolesClaim, 'roles');
  });

  it('reads role arrays and role maps without provider-specific claim formats', () => {
    assert.deepStrictEqual(listRoles({ roles: ['member', 'treasurer'] }), ['member', 'treasurer']);
    assert.deepStrictEqual(listRoles({ roles: { member: true, treasurer: true } }), ['member', 'treasurer']);
    assert.strictEqual(hasRole({ 'application': { roles: ['member'] } }, 'member', undefined, 'application.roles'), true);
    assert.strictEqual(hasTreasurerRole({ roles: ['treasurer'] }), true);
    assert.strictEqual(hasTreasurerRole({ roles: ['member'] }), false);
  });

  it('can read UI role hints from the OIDC access-token payload', () => {
    const payload = Buffer.from(JSON.stringify({ roles: ['member'] })).toString('base64url');
    const token = `header.${payload}.signature`;
    assert.deepStrictEqual(listRoles({}, token), ['member']);
  });

  it('returns no roles for absent or malformed claims', () => {
    assert.deepStrictEqual(listRoles(null), []);
    assert.deepStrictEqual(listRoles({ roles: 42 }), []);
    assert.deepStrictEqual(listRoles({}, 'not-a-jwt'), []);
  });
});
