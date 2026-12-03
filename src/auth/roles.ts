/** Untrusted UI hints decoded from access-token claims; backend verifies and authorizes. */

function decodeJwtPayload(token: string | undefined): Record<string, unknown> | null {
  if (!token) return null;

  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function claimAtPath(source: unknown, claimPath: string): unknown {
  if (!source || typeof source !== 'object') return undefined;
  return claimPath.split('.').filter(Boolean).reduce<unknown>((current, segment) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[segment];
  }, source);
}

function rolesFromClaim(value: unknown, orgId?: string): string[] {
  if (typeof value === 'string') return value.split(/[ ,]+/).filter(Boolean);
  if (Array.isArray(value)) return value.filter((role): role is string => typeof role === 'string');
  if (!value || typeof value !== 'object') return [];

  return Object.entries(value as Record<string, unknown>).flatMap(([role, grants]) => {
    if (typeof grants === 'string') return grants.trim() ? [role] : [];
    if (!grants || typeof grants !== 'object' || Array.isArray(grants)) return [];

    const grantMap = grants as Record<string, unknown>;
    if (orgId) {
      const grant = grantMap[orgId];
      return typeof grant === 'string' && grant.trim() ? [role] : [];
    }
    return Object.values(grantMap).some((grant) => typeof grant === 'string' && grant.trim())
      ? [role]
      : [];
  });
}

/** Parse role hints from a profile or decoded access token. */
export function listRoles(
  profile: unknown,
  accessToken?: string,
  claimPath = 'roles',
  orgId?: string
): string[] {
  const claims = [profile, decodeJwtPayload(accessToken)];
  return [...new Set(claims.flatMap((source) => rolesFromClaim(claimAtPath(source, claimPath), orgId)))];
}

/** Backend-aligned UI gating must use access-token roles, never ID-token/UserInfo roles. */
export function listAccessTokenRoles(accessToken?: string, claimPath = 'roles', orgId?: string): string[] {
  return listRoles(undefined, accessToken, claimPath, orgId);
}

export function hasRole(
  profile: unknown,
  role: string,
  accessToken?: string,
  claimPath = 'roles',
  orgId?: string
): boolean {
  return listRoles(profile, accessToken, claimPath, orgId).includes(role);
}

export function hasTreasurerRole(
  profile: unknown,
  accessToken?: string,
  claimPath = 'roles',
  orgId?: string
): boolean {
  return hasRole(profile, 'treasurer', accessToken, claimPath, orgId);
}
