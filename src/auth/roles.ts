/**
 * UI role hints read from OIDC claims. These only shape navigation; the backend
 * remains the authorization authority for every operation.
 */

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

function rolesFromClaim(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(/[ ,]+/).filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value.filter((role): role is string => typeof role === 'string');
  }
  if (value && typeof value === 'object') {
    return Object.keys(value);
  }
  return [];
}

export function listRoles(
  profile: unknown,
  accessToken?: string,
  claimPath = 'roles'
): string[] {
  const claims = [profile, decodeJwtPayload(accessToken)];
  const roles = claims.flatMap((source) => rolesFromClaim(claimAtPath(source, claimPath)));
  return [...new Set(roles)];
}

export function hasRole(
  profile: unknown,
  role: string,
  accessToken?: string,
  claimPath = 'roles'
): boolean {
  return listRoles(profile, accessToken, claimPath).includes(role);
}

export function hasTreasurerRole(
  profile: unknown,
  accessToken?: string,
  claimPath = 'roles'
): boolean {
  return hasRole(profile, 'treasurer', accessToken, claimPath);
}
