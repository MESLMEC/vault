/**
 * MESL Vault Backend API Client
 * Generated and typed against mesl-finance-backend/docs/openapi.json (OpenAPI 3.1.0)
 *
 * Handles HTTP requests, JWT authentication, and RFC 9457 error normalization.
 */

import {
  CostCenterKind,
  CostCenterStatus,
  IncomeSource,
  EntryKind,
  AdjustmentKind,
  AssetMode,
  AssetOwner,
  AssetEventKind,
  AcquireSource,
} from '../lib/db/types';
import { getStoredOidcAccessToken, hasStoredOidcUser } from '../auth/oidcStorage';

// =====================================================================================
// OPENAPI SCHEMA TYPES
// =====================================================================================

export interface EnvelopeOut {
  id: number;
  name: string;
  is_pool: boolean;
  target_cap: number | null;
  alloc_priority: number | null;
  active: boolean;
  balance?: number;
}

export interface CreateEnvelopeRequest {
  name: string;
  target_cap?: number | null;
  alloc_priority?: number | null;
}

export interface RenameEnvelopeRequest {
  name: string;
}

export interface EnvelopeSettingsRequest {
  target_cap: number | null;
  alloc_priority: number | null;
}

export interface CostCenterOut {
  id: number;
  name: string;
  kind: CostCenterKind;
  status: CostCenterStatus;
}

export interface CreateCostCenterRequest {
  name: string;
  kind: CostCenterKind;
}

export interface RenameCostCenterRequest {
  name: string;
}

export interface SetCostCenterStatusRequest {
  status: CostCenterStatus;
}

export interface SetCostCenterKindRequest {
  kind: CostCenterKind;
}

export interface AllocationContextOut {
  pool_balance: number;
  member_credit_held: number;
  pool_after_member_credit: number;
}

export interface StandingOut {
  member_id: number;
  member_name: string;
  is_member_now: boolean;
  weeks_owed: number;
  owed: number;
  credits: number;
  balance: number;
  weeks_overdue: number;
  oldest_unpaid_week: string | null;
}

/** Self-service contracts from mesl-finance-backend#16. */
export type MyStandingOut = StandingOut;

export interface MyTransactionOut {
  id: number;
  kind: 'deposit' | 'expense';
  occurred_on: string;
  note: string;
  source: IncomeSource | null;
  /** Signed whole BDT: positive paid in, negative refunded out. */
  amount: number;
}

export interface MyLoanOut {
  asset_id: number;
  asset_name: string;
  quantity: number;
}

export interface MemberIdentityOut {
  issuer: string;
  subject: string;
}

export interface MovedIdentityOut extends MemberIdentityOut {
  member_id: number;
}

export interface DeletedMemberOut {
  id: number;
}

export interface FeeRateOut {
  id: number;
  effective_from: string; // YYYY-MM-DD
  amount: number;
  recorded_at: string;
  recorded_by: string;
}

export interface CreateFeeRateRequest {
  effective_from: string;
  amount: number;
}

export interface ShutdownEventOut {
  id: number;
  week_start: string;
  is_shutdown: boolean;
  reason: string | null;
  recorded_at: string;
  recorded_by: string;
}

export interface ShutdownStateOut {
  week_start: string;
  event_id: number;
  reason: string;
  recorded_at: string;
  recorded_by: string;
}

export interface SetShutdownRequest {
  weeks: string[];
  is_shutdown?: boolean;
  reason?: string;
}

export interface ShutdownResult {
  weeks: number;
}

export interface MemberOut {
  id: number;
  name: string;
  batch: string | null;
  note: string;
}

export interface CreateMemberRequest {
  name: string;
  iam_subject: string;
  batch?: string | null;
  note?: string;
}

export interface EditMemberRequest {
  name?: string;
  batch?: string | null;
  note?: string;
}

export interface MembershipPeriodOut {
  id: number;
  member_id: number;
  start_date: string;
  end_date: string | null;
}

export interface StartPeriodRequest {
  start_date: string;
}

export interface EndPeriodRequest {
  end_date: string;
}

export interface AdjustmentOut {
  id: number;
  member_id: number;
  kind: AdjustmentKind;
  amount: number;
  occurred_on: string;
  recorded_at: string;
  recorded_by: string;
  note: string;
}

export interface CreateAdjustmentRequest {
  kind: AdjustmentKind;
  amount: number;
  occurred_on: string;
  note: string;
}

export interface EntryLineOut {
  envelope_id: number;
  amount: number;
}

export interface EntryOut {
  id: number;
  tenure_id: number;
  occurred_on: string;
  recorded_at: string;
  recorded_by: string;
  kind: EntryKind;
  note: string;
  tag: string | null;
  cost_center_id: number | null;
  source: IncomeSource | null;
  member_id: number | null;
  corrected_from: number | null;
  lines: EntryLineOut[];
  net_effect: number;
  size: number;
}

export interface LedgerLineOut {
  id: number;
  transaction_id: number;
  envelope_id: number;
  amount: number;
}

export interface EntryCreated {
  id: number;
}

export interface DepositRequest {
  amount: number;
  occurred_on: string;
  source: IncomeSource;
  note?: string;
  tag?: string | null;
  cost_center_id?: number | null;
  member_id?: number;
  envelope_id?: number;
  idempotency_key?: string;
}

export interface ExpenseRequest {
  amount: number;
  envelope_id: number;
  occurred_on: string;
  cost_center_id?: number | null;
  tag?: string | null;
  note?: string | null;
}

export interface ExpenseCreated {
  id: number;
  kind: string;
  balance: number;
}

export interface TransferRequest {
  amount: number;
  from_envelope_id: number;
  to_envelope_id: number;
  occurred_on: string;
  cost_center_id?: number | null;
  tag?: string | null;
  note: string;
}

export interface TransferCreated {
  id: number;
  kind: string;
  from_balance: number;
  to_balance: number;
}

export interface RefundRequest {
  amount: number;
  occurred_on: string;
  member_id: number;
  cost_center_id?: number | null;
  tag?: string | null;
  note?: string;
}

export interface RefundCreated {
  id: number;
  kind: string;
  balance: number;
}

export interface FixAmountRequest {
  amount: number;
  occurred_on: string;
  note: string;
}

export interface FixAmountCreated {
  id: number;
  reversal_id: number;
  corrected_from: number;
  kind: string;
  balance: number;
}

export interface LabelEditRequest {
  occurred_on?: string | null;
  note?: string | null;
  tag?: string | null;
  cost_center_id?: number | null;
  source?: IncomeSource | null;
}

export interface EntryLabelsOut {
  id: number;
  kind: string;
  note: string;
  tag: string | null;
  cost_center_id: number | null;
  occurred_on: string;
  source: IncomeSource | null;
}

export interface AllocationSuggestionRequest {
  amount: number;
  shares?: Record<string, number> | null;
}

export interface AllocationSuggestionOut {
  envelope_id: number;
  envelope_name: string;
  balance: number;
  target_cap: number | null;
  alloc_priority: number | null;
  gap: number | null;
  phase: string;
  suggested: number;
}

export interface ConfirmAllocationRequest {
  amounts: Record<string, number>;
  note: string;
  occurred_on: string;
}

export interface AllocationConfirmedOut {
  id: number;
  kind: string;
  pool_balance: number;
}

export interface SweepRequest {
  cost_center_id: number;
  from_envelope_id: number;
  note: string;
  occurred_on: string;
}

export interface SweepCreated {
  id: number;
  kind: EntryKind;
  from_balance: number;
  pool_balance: number;
}

export interface AssetOut {
  id: number;
  name: string;
  mode: AssetMode;
  ownership: AssetOwner;
  tag: string | null;
  note: string;
}

export interface CreateAssetRequest {
  name: string;
  mode: AssetMode;
  ownership: AssetOwner;
  tag?: string | null;
  note?: string;
}

export interface EditAssetRequest {
  name?: string | null;
  mode?: AssetMode | null;
  ownership?: AssetOwner | null;
  tag?: string | null;
  note?: string | null;
}

export interface AssetStateOut {
  asset_id: number;
  asset_name: string;
  mode: AssetMode;
  ownership: AssetOwner;
  tag: string | null;
  stock: number;
  damaged: number;
  with_members: number;
  lost: number;
  scrapped: number;
  exchanged: number;
}

export interface WhoHasWhatOut {
  asset_id: number;
  asset_name: string;
  member_id: number;
  member_name: string;
  quantity: number;
  borrowed_date?: string;
}

export interface AssetActivityOut {
  asset_name: string;
  events: number;
  kind: string;
  ownership: string;
  source: string | null;
  units: number;
}

export interface AssetEventRequest {
  kind: AssetEventKind;
  quantity: number;
  occurred_on: string;
  note?: string;
  member_id?: number | null;
  source?: AcquireSource | null;
  ledger_transaction_id?: number | null;
}

export interface AssetEventOut {
  id: number;
  asset_id: number;
  kind: string;
  quantity: number;
  occurred_on: string;
  note: string;
  ledger_transaction_id?: number | null;
}

export interface FixEventRequest {
  quantity: number;
  occurred_on: string;
  note?: string;
}

export interface FixEventOut {
  id: number;
  asset_id: number;
  kind: string;
  quantity: number;
  occurred_on: string;
  note: string;
  reversal_id: number;
  ledger_transaction_id?: number | null;
}

export interface CostCenterSummaryOut {
  cost_center_id: number;
  name: string;
  kind: CostCenterKind;
  status: CostCenterStatus;
  money_in: number;
  money_out: number;
  swept: number;
  leftover: number;
}

export interface ReconciliationStatusOut {
  last_match_id: number | null;
  last_match_date: string | null;
  last_match_through_entry: number | null;
  days_since_last_match: number | null;
  entries_since_last_match: number;
  latest_attempt_matched: boolean | null;
  latest_difference: number | null;
}

export interface ReconcileRequest {
  counted_total: number;
  counted?: Record<string, number> | null;
  note?: string;
}

export interface ReconcileOut {
  id: number;
  through_entry_id: number;
  system_total: number;
  counted_total: number;
  difference: number;
  matched: boolean;
}

export interface UnverifiedEntryOut {
  id: number;
  tenure_id: number;
  kind: string;
  occurred_on: string;
  recorded_at: string;
  recorded_by: string;
  note: string;
  tag: string | null;
  cost_center_id: number | null;
  member_id: number | null;
  reverses_id: number | null;
  is_voided: boolean;
  net_effect: number;
  size: number;
}

export interface DifferenceSuspectOut {
  entry_id: number;
  kind: string;
  occurred_on: string;
  effect: number;
  note: string;
  why: string;
}

export interface CloseTenureRequest {
  close_on: string;
  next_name: string;
}

export interface CloseTenureOut {
  id: number;
  name: string;
  opened_on: string;
}

export interface TenureOut {
  id: number;
  name: string;
  opened_on: string;
  closed_on: string | null;
  closed_at: string | null;
  closing_checksum: string | null;
}

export interface AssetSnapshotOut {
  tenure_id: number;
  asset_id: number;
  as_of: string;
  stock: number;
  damaged: number;
  held: number;
  lost: number;
  scrapped: number;
  exchanged: number;
}

export interface HoldingSnapshotOut {
  tenure_id: number;
  asset_id: number;
  member_id: number;
  quantity: number;
}

export interface MemberSnapshotOut {
  tenure_id: number;
  member_id: number;
  as_of: string;
  weeks_owed: number;
  owed: number;
  credits: number;
  balance: number;
  weeks_overdue: number;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string | any;
  instance?: string;
}

export interface ApiRefusalError extends Error {
  title?: string;
  reason: string;
  remediation?: string;
  status?: number;
  raw?: any;
}

// =====================================================================================
// AUTH & CONFIGURATION STORAGE
// =====================================================================================

/**
 * Generates a standard RFC 4122 v4 UUID string suitable for Idempotency-Key headers.
 */
export function generateIdempotencyKey(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const TOKEN_KEY = 'mesl_backend_token';
const USERNAME_KEY = 'mesl_backend_username';
const MODE_KEY = 'mesl_backend_mode'; // 'auto' | 'backend' | 'engine'
const API_URL_KEY = 'mesl_backend_api_url';

const memoryStore = new Map<string, string>();

function safeGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem) {
      return localStorage.getItem(key);
    }
  } catch {}
  return memoryStore.get(key) ?? null;
}

function safeSet(key: string, val: string): void {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.setItem) {
      localStorage.setItem(key, val);
      return;
    }
  } catch {}
  memoryStore.set(key, val);
}

function safeRemove(key: string): void {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.removeItem) {
      localStorage.removeItem(key);
      return;
    }
  } catch {}
  memoryStore.delete(key);
}

/**
 * Resolves the configured API base URL from environment variables (VITE_API_URL or VITE_BACKEND_URL).
 * Safely guards against non-browser/non-Vite environments (e.g. Node.js unit tests).
 */
export function getEnvApiUrl(): string {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      const val = import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL;
      if (typeof val === 'string' && val.trim()) {
        return val.trim().replace(/\/+$/, '');
      }
    }
  } catch {}
  try {
    if (typeof process !== 'undefined' && process.env) {
      const val = process.env.VITE_API_URL || process.env.VITE_BACKEND_URL;
      if (typeof val === 'string' && val.trim()) {
        return val.trim().replace(/\/+$/, '');
      }
    }
  } catch {}
  return '';
}

export const authStorage = {
  /**
   * Synchronous token lookup for the service layer. Prefers a live OIDC access
   * token, then falls back to the legacy stored token only when no OIDC session
   * exists (tests / pre-OIDC sessions). Authorization decisions must use the
   * OIDC session, not this value.
   */
  hasSession(): boolean {
    return hasStoredOidcUser() || !!safeGet(TOKEN_KEY);
  },
  hasOidcSession(): boolean {
    return hasStoredOidcUser();
  },
  getToken(): string | null {
    const oidcToken = getStoredOidcAccessToken();
    if (oidcToken) {
      return oidcToken;
    }
    // An OIDC session exists but its token is expired: do not resurrect a
    // stale password-login token.
    if (hasStoredOidcUser()) {
      return null;
    }
    return safeGet(TOKEN_KEY);
  },
  setToken(token: string): void {
    safeSet(TOKEN_KEY, token);
  },
  clearToken(): void {
    safeRemove(TOKEN_KEY);
  },
  getUsername(): string {
    return safeGet(USERNAME_KEY) || 'treasurer';
  },
  setUsername(username: string): void {
    safeSet(USERNAME_KEY, username);
  },
  getMode(): 'auto' | 'backend' | 'engine' {
    return (safeGet(MODE_KEY) as any) || 'auto';
  },
  setMode(mode: 'auto' | 'backend' | 'engine'): void {
    safeSet(MODE_KEY, mode);
  },
  getBaseUrl(): string {
    const custom = safeGet(API_URL_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, '');
    }
    return getEnvApiUrl();
  },
  setBaseUrl(url: string): void {
    if (url && url.trim()) {
      safeSet(API_URL_KEY, url.trim().replace(/\/+$/, ''));
    } else {
      safeRemove(API_URL_KEY);
    }
  },
  getDefaultBaseUrl(): string {
    return getEnvApiUrl();
  },
};

// =====================================================================================
// HTTP CLIENT CORE
// =====================================================================================

/**
 * Resolves the bearer token from the live OIDC session first (refreshing it if
 * needed), then falls back to the legacy synchronous storage for tests.
 */
async function resolveAccessToken(): Promise<string | null> {
  if (typeof window !== 'undefined') {
    try {
      const { getAccessToken } = await import('../auth/oidc');
      const token = await getAccessToken();
      if (token) {
        return token;
      }
    } catch {
      // Fall through to the legacy token store.
    }
  }
  return authStorage.getToken();
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = authStorage.getBaseUrl();
  const url = `${baseUrl}${path}`;
  const token = await resolveAccessToken();

  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (netErr: any) {
    const error: ApiRefusalError = new Error(
      `Cannot connect to MESL Finance backend at ${url}. ${netErr.message || ''}`
    ) as ApiRefusalError;
    error.reason = `Backend server is unreachable (${netErr.message || 'Network error'}).`;
    error.remediation = baseUrl
      ? `Ensure the Finance API at ${baseUrl} is running and reachable (verify CORS and network).`
      : 'Ensure the Finance API is running and reachable.';
    error.raw = netErr;
    throw error;
  }

  if (!response.ok) {
    let errorData: any = null;
    try {
      errorData = await response.json();
    } catch {
      errorData = { detail: await response.text() };
    }

    const err: ApiRefusalError = new Error(
      errorData?.detail?.toString() || errorData?.title || `Request failed with status ${response.status}`
    ) as ApiRefusalError;
    err.status = response.status;
    err.raw = errorData;

    // Handle 401 Unauthorized
    if (response.status === 401) {
      err.title = 'Authentication Required';
      err.reason = 'Authentication Required or Expired.';
      err.remediation = 'Sign in through the configured identity provider and retry.';
      err.message = err.reason;
      throw err;
    }

    // Handle 422 Validation Error
    if (response.status === 422) {
      err.title = 'Validation Error (422)';
      if (Array.isArray(errorData?.detail)) {
        const messages = errorData.detail
          .map((d: any) => `${d.loc?.join('.') || 'field'}: ${d.msg}`)
          .join('; ');
        err.reason = `Validation failed: ${messages}`;
      } else {
        err.reason = errorData?.detail || errorData?.title || 'Validation failed';
      }
      err.remediation = 'Please check the values entered and submit again.';
      err.message = err.reason;
      throw err;
    }

    // Handle 5xx Server Errors
    if (response.status >= 500) {
      let detailStr = '';
      if (typeof errorData?.detail === 'string') {
        detailStr = errorData.detail;
      } else if (typeof errorData?.title === 'string') {
        detailStr = errorData.title;
      } else if (errorData?.detail && typeof errorData.detail === 'object') {
        detailStr = JSON.stringify(errorData.detail);
      }

      if (detailStr.includes('<html') || detailStr.includes('<!DOCTYPE') || detailStr.includes('<body')) {
        detailStr = 'Internal server error occurred.';
      }

      err.title = `Backend Server Error (${response.status})`;
      err.reason = detailStr
        ? `Backend Server Error (${response.status}): ${detailStr}`
        : `Backend Server Error (${response.status}): The server encountered an internal error and could not complete the transaction.`;
      err.remediation = 'The transaction was NOT completed on the server. Please check the backend server logs for details or try again later.';
      err.message = err.reason;
      throw err;
    }

    // Handle 400 Bad Request
    if (response.status === 400) {
      err.title = 'Invalid Request (400)';
      err.reason = errorData?.detail || errorData?.title || 'Bad request';
      err.remediation = 'Please verify the transaction details and retry.';
      err.message = err.reason;
      throw err;
    }

    // Handle RFC 9457 Problem Details (409, 404, etc.)
    err.reason = errorData?.detail || errorData?.title || `Backend error (${response.status})`;
    if (response.status === 409) {
      err.title = 'Business Rule Refusal (Conflict 409)';
      const isIdempotencyConflict =
        errorData?.type?.includes('idempotency') ||
        errorData?.title?.toLowerCase().includes('idempotency') ||
        err.reason.toLowerCase().includes('idempotency');
      if (isIdempotencyConflict) {
        err.remediation = 'This Idempotency-Key was previously submitted with different request parameters. Replaying with identical parameters will return the original response.';
      } else {
        err.remediation = 'The requested operation violates database business constraints (e.g., negative balance, duplicate name, or closed tenure).';
      }
    } else if (response.status === 404) {
      err.title = 'Not Found (404)';
      err.remediation = 'The requested entity could not be found.';
    } else {
      err.title = `Request Failed (${response.status})`;
      err.remediation = 'Review the transaction details and retry.';
    }
    err.message = err.reason;

    throw err;
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

// =====================================================================================
// BACKEND API CLIENT OBJECT
// =====================================================================================

export const backendApi = {
  // Health & Connectivity probe
  async probeHealth(): Promise<{ online: boolean; authenticated: boolean }> {
    try {
      const baseUrl = authStorage.getBaseUrl();
      const token = await resolveAccessToken();
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        return { online: true, authenticated: true };
      }
      if (res.status === 401) {
        return { online: true, authenticated: false };
      }
      return { online: true, authenticated: false };
    } catch {
      return { online: false, authenticated: false };
    }
  },

  async getHealth(): Promise<string[]> {
    return request<string[]>('/api/v1/health');
  },

  // Authentication is handled by generic OIDC in the browser. The backend
  // validates bearer access tokens and does not issue frontend tokens.
  logout(): void {
    authStorage.clearToken();
  },

  // Cost Centers (Phase 5)
  async getCostCenters(params?: { kind?: CostCenterKind; status?: CostCenterStatus }): Promise<CostCenterOut[]> {
    const query = new URLSearchParams();
    if (params?.kind) query.set('kind', params.kind);
    if (params?.status) query.set('status', params.status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return request<CostCenterOut[]>(`/api/v1/cost-centers${qs}`);
  },

  async createCostCenter(data: CreateCostCenterRequest): Promise<CostCenterOut> {
    return request<CostCenterOut>('/api/v1/cost-centers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async renameCostCenter(costCenterId: number, name: string): Promise<CostCenterOut> {
    return request<CostCenterOut>(`/api/v1/cost-centers/${costCenterId}/rename`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  async setCostCenterStatus(costCenterId: number, status: CostCenterStatus): Promise<CostCenterOut> {
    return request<CostCenterOut>(`/api/v1/cost-centers/${costCenterId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },

  async setCostCenterKind(costCenterId: number, kind: CostCenterKind): Promise<CostCenterOut> {
    return request<CostCenterOut>(`/api/v1/cost-centers/${costCenterId}/kind`, {
      method: 'POST',
      body: JSON.stringify({ kind }),
    });
  },

  // Envelopes (Phase 5)
  async getEnvelopes(): Promise<EnvelopeOut[]> {
    return request<EnvelopeOut[]>('/api/v1/envelopes');
  },

  async createEnvelope(data: CreateEnvelopeRequest): Promise<EnvelopeOut> {
    return request<EnvelopeOut>('/api/v1/envelopes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async renameEnvelope(envelopeId: number, name: string): Promise<EnvelopeOut> {
    return request<EnvelopeOut>(`/api/v1/envelopes/${envelopeId}/rename`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  async updateEnvelopeSettings(envelopeId: number, data: EnvelopeSettingsRequest): Promise<EnvelopeOut> {
    return request<EnvelopeOut>(`/api/v1/envelopes/${envelopeId}/settings`, {
      method: 'POST',
      body: JSON.stringify({
        target_cap: data.target_cap !== undefined ? data.target_cap : null,
        alloc_priority: data.alloc_priority !== undefined ? data.alloc_priority : null,
      }),
    });
  },

  async deactivateEnvelope(envelopeId: number): Promise<EnvelopeOut> {
    return request<EnvelopeOut>(`/api/v1/envelopes/${envelopeId}/deactivate`, {
      method: 'POST',
    });
  },

  // Allocation Context (Phase 7)
  async getAllocationContext(): Promise<AllocationContextOut> {
    return request<AllocationContextOut>('/api/v1/allocation-context');
  },

  // Read-only self-service (mesl-finance-backend#16)
  async getMyStanding(): Promise<MyStandingOut> {
    return request<MyStandingOut>('/api/v1/me/standing');
  },

  async getMyTransactions(): Promise<MyTransactionOut[]> {
    return request<MyTransactionOut[]>('/api/v1/me/transactions');
  },

  async getMyLoans(): Promise<MyLoanOut[]> {
    return request<MyLoanOut[]>('/api/v1/me/loans');
  },

  // Fees & Dues (Phase 7)
  async getDues(): Promise<StandingOut[]> {
    return request<StandingOut[]>('/api/v1/dues');
  },

  async getFeeRates(): Promise<FeeRateOut[]> {
    return request<FeeRateOut[]>('/api/v1/fee-rates');
  },

  async addFeeRate(data: CreateFeeRateRequest): Promise<FeeRateOut> {
    return request<FeeRateOut>('/api/v1/fee-rates', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getShutdownWeeks(): Promise<ShutdownEventOut[]> {
    return request<ShutdownEventOut[]>('/api/v1/shutdown-weeks');
  },

  async getShutdownState(): Promise<ShutdownStateOut[]> {
    return request<ShutdownStateOut[]>('/api/v1/shutdown-weeks/state');
  },

  async setShutdownWeeks(data: SetShutdownRequest): Promise<ShutdownResult> {
    return request<ShutdownResult>('/api/v1/shutdown-weeks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Members & Periods & Adjustments (Phase 7)
  async getMembers(): Promise<MemberOut[]> {
    return request<MemberOut[]>('/api/v1/members');
  },

  async createMember(data: CreateMemberRequest): Promise<MemberOut> {
    return request<MemberOut>('/api/v1/members', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async editMember(memberId: number, data: EditMemberRequest): Promise<MemberOut> {
    return request<MemberOut>(`/api/v1/members/${memberId}/edit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getMemberIdentities(memberId: number): Promise<MemberIdentityOut[]> {
    return request<MemberIdentityOut[]>(`/api/v1/members/${memberId}/identities`);
  },

  async moveMemberIdentity(memberId: number, identity: MemberIdentityOut): Promise<MovedIdentityOut> {
    return request<MovedIdentityOut>(`/api/v1/members/${memberId}/identities/move`, {
      method: 'POST',
      body: JSON.stringify(identity),
    });
  },

  async deleteMember(memberId: number): Promise<DeletedMemberOut> {
    return request<DeletedMemberOut>(`/api/v1/members/${memberId}`, { method: 'DELETE' });
  },

  async getMemberPeriods(memberId: number): Promise<MembershipPeriodOut[]> {
    return request<MembershipPeriodOut[]>(`/api/v1/members/${memberId}/periods`);
  },

  async startMemberPeriod(memberId: number, startDate: string): Promise<MembershipPeriodOut> {
    return request<MembershipPeriodOut>(`/api/v1/members/${memberId}/periods/start`, {
      method: 'POST',
      body: JSON.stringify({ start_date: startDate }),
    });
  },

  async endMemberPeriod(memberId: number, endDate: string): Promise<MembershipPeriodOut> {
    return request<MembershipPeriodOut>(`/api/v1/members/${memberId}/periods/end`, {
      method: 'POST',
      body: JSON.stringify({ end_date: endDate }),
    });
  },

  async getMemberAdjustments(memberId: number): Promise<AdjustmentOut[]> {
    return request<AdjustmentOut[]>(`/api/v1/members/${memberId}/adjustments`);
  },

  async addMemberAdjustment(memberId: number, data: CreateAdjustmentRequest): Promise<AdjustmentOut> {
    return request<AdjustmentOut>(`/api/v1/members/${memberId}/adjustments`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Ledger Transactions (Phase 6 & 7)
  async getEntries(tenureId?: number): Promise<EntryOut[]> {
    const qs = tenureId ? `?tenure_id=${tenureId}` : '';
    return request<EntryOut[]>(`/api/v1/entries${qs}`);
  },

  async getLedgerLines(tenureId?: number): Promise<LedgerLineOut[]> {
    const qs = tenureId ? `?tenure_id=${tenureId}` : '';
    try {
      const entries = await this.getEntries(tenureId);
      const lines: LedgerLineOut[] = [];
      let lineId = 1;
      for (const entry of entries) {
        if (entry.lines) {
          for (const line of entry.lines) {
            lines.push({
              id: lineId++,
              transaction_id: entry.id,
              envelope_id: line.envelope_id,
              amount: line.amount,
            });
          }
        }
      }
      return lines;
    } catch {
      return request<LedgerLineOut[]>(`/api/v1/ledger-lines${qs}`);
    }
  },

  async recordDeposit(data: DepositRequest, idempotencyKey?: string): Promise<EntryCreated> {
    if (!data.source) {
      throw new Error('source is required for deposits.');
    }
    const payload: Record<string, any> = {
      amount: data.amount,
      occurred_on: data.occurred_on,
      source: data.source,
      note: data.note ?? '',
    };
    if (data.tag !== undefined && data.tag !== null) payload.tag = data.tag;
    if (data.cost_center_id !== undefined && data.cost_center_id !== null) {
      payload.cost_center_id = data.cost_center_id;
    }
    if (data.source === 'weekly_fee') {
      if (!data.member_id) {
        throw new Error('member_id is required when source is weekly_fee.');
      }
      payload.member_id = data.member_id;
      // envelope_id must be omitted
    } else {
      // member_id is forbidden
      if (data.member_id !== undefined && data.member_id !== null) {
        throw new Error('member_id is forbidden when source is not weekly_fee.');
      }
      if (data.envelope_id !== undefined && data.envelope_id !== null) {
        payload.envelope_id = data.envelope_id;
      }
    }

    const key = (idempotencyKey || data.idempotency_key || generateIdempotencyKey()).trim();
    if (!key) {
      throw new Error('Idempotency-Key header must not be blank.');
    }

    return request<EntryCreated>('/api/v1/deposits', {
      method: 'POST',
      headers: {
        'Idempotency-Key': key,
      },
      body: JSON.stringify(payload),
    });
  },

  async recordExpense(data: ExpenseRequest): Promise<ExpenseCreated> {
    return request<ExpenseCreated>('/api/v1/expenses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async recordTransfer(data: TransferRequest): Promise<TransferCreated> {
    return request<TransferCreated>('/api/v1/transfers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async recordRefund(data: RefundRequest): Promise<RefundCreated> {
    if (!data.member_id) {
      throw new Error('member_id is strictly required for refunds.');
    }
    const payload: Record<string, any> = {
      amount: data.amount,
      occurred_on: data.occurred_on,
      member_id: data.member_id,
      note: data.note ?? '',
    };
    if (data.tag !== undefined && data.tag !== null) payload.tag = data.tag;
    if (data.cost_center_id !== undefined && data.cost_center_id !== null) {
      payload.cost_center_id = data.cost_center_id;
    }
    return request<RefundCreated>('/api/v1/refunds', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async fixAmount(entryId: number, data: FixAmountRequest): Promise<FixAmountCreated> {
    if (!data.note || !data.note.trim()) {
      throw new Error('A non-blank note is required when fixing an entry amount.');
    }
    return request<FixAmountCreated>(`/api/v1/entries/${entryId}/fix-amount`, {
      method: 'POST',
      body: JSON.stringify({
        amount: data.amount,
        occurred_on: data.occurred_on,
        note: data.note.trim(),
      }),
    });
  },

  async editLabels(entryId: number, data: LabelEditRequest): Promise<EntryLabelsOut> {
    return request<EntryLabelsOut>(`/api/v1/entries/${entryId}/edit-labels`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Cost Center Summary
  async getCostCenterSummary(costCenterId: number): Promise<CostCenterSummaryOut> {
    return request<CostCenterSummaryOut>(`/api/v1/cost-centers/${costCenterId}/summary`);
  },

  // Allocation Suggestions & Confirmations & Sweeps
  async getAllocationSuggestion(data: AllocationSuggestionRequest): Promise<AllocationSuggestionOut[]> {
    return request<AllocationSuggestionOut[]>('/api/v1/allocation-suggestion', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async confirmAllocation(data: ConfirmAllocationRequest): Promise<AllocationConfirmedOut> {
    return request<AllocationConfirmedOut>('/api/v1/allocations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async recordSweep(data: SweepRequest): Promise<SweepCreated> {
    return request<SweepCreated>('/api/v1/sweeps', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Assets & Equipment
  async getAssets(): Promise<AssetOut[]> {
    return request<AssetOut[]>('/api/v1/assets');
  },

  async createAsset(data: CreateAssetRequest): Promise<AssetOut> {
    return request<AssetOut>('/api/v1/assets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async editAsset(assetId: number, data: EditAssetRequest): Promise<AssetOut> {
    return request<AssetOut>(`/api/v1/assets/${assetId}/edit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAssetState(): Promise<AssetStateOut[]> {
    return request<AssetStateOut[]>('/api/v1/assets/state');
  },

  async getAssetHoldings(): Promise<WhoHasWhatOut[]> {
    return request<WhoHasWhatOut[]>('/api/v1/assets/holdings');
  },

  async getReplacementQueue(): Promise<AssetStateOut[]> {
    return request<AssetStateOut[]>('/api/v1/assets/replacement-queue');
  },

  async getAssetActivity(params: { from_date: string; to_date: string }): Promise<AssetActivityOut[]> {
    if (!params?.from_date || !params?.to_date) {
      throw new Error('from_date and to_date are required query parameters for asset activity.');
    }
    const query = new URLSearchParams();
    query.set('from_date', params.from_date);
    query.set('to_date', params.to_date);
    return request<AssetActivityOut[]>(`/api/v1/assets/activity?${query.toString()}`);
  },

  async recordAssetEvent(assetId: number, data: AssetEventRequest): Promise<AssetEventOut> {
    const payload: Record<string, any> = {
      kind: data.kind,
      quantity: data.quantity,
      occurred_on: data.occurred_on,
      note: data.note ?? '',
    };
    if (['lent', 'returned', 'damaged', 'lost'].includes(data.kind) && data.member_id != null) {
      payload.member_id = data.member_id;
    }
    if (data.kind === 'acquired') {
      if (data.source != null) {
        payload.source = data.source;
      }
      if (data.ledger_transaction_id != null) {
        payload.ledger_transaction_id = data.ledger_transaction_id;
      }
    }
    return request<AssetEventOut>(`/api/v1/assets/${assetId}/events`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async fixAssetEvent(assetId: number, eventId: number, data: FixEventRequest): Promise<FixEventOut> {
    const payload = {
      quantity: data.quantity,
      occurred_on: data.occurred_on,
      note: data.note ?? '',
    };
    return request<FixEventOut>(`/api/v1/assets/${assetId}/events/${eventId}/fix`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Reconciliation
  async getReconciliationStatus(): Promise<ReconciliationStatusOut> {
    return request<ReconciliationStatusOut>('/api/v1/reconciliation-status');
  },

  async recordReconciliation(data: ReconcileRequest): Promise<ReconcileOut> {
    return request<ReconcileOut>('/api/v1/reconciliations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getUnverifiedEntries(): Promise<UnverifiedEntryOut[]> {
    return request<UnverifiedEntryOut[]>('/api/v1/unverified-entries');
  },

  async getDifferenceSuspects(difference: number, envelopeId?: number): Promise<DifferenceSuspectOut[]> {
    const query = new URLSearchParams();
    query.set('difference', difference.toString());
    if (envelopeId != null) query.set('envelope_id', envelopeId.toString());
    return request<DifferenceSuspectOut[]>(`/api/v1/difference-suspects?${query.toString()}`);
  },

  // Tenures & Snapshots
  async getOpenTenure(): Promise<TenureOut> {
    return request<TenureOut>('/api/v1/tenures/open');
  },

  async getTenures(): Promise<TenureOut[]> {
    return request<TenureOut[]>('/api/v1/tenures');
  },

  async closeTenure(data: CloseTenureRequest): Promise<CloseTenureOut> {
    return request<CloseTenureOut>('/api/v1/tenures/close', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getTenureAssetSnapshots(tenureId: number): Promise<AssetSnapshotOut[]> {
    return request<AssetSnapshotOut[]>(`/api/v1/tenures/${tenureId}/asset-snapshots`);
  },

  async getTenureHoldingSnapshots(tenureId: number): Promise<HoldingSnapshotOut[]> {
    return request<HoldingSnapshotOut[]>(`/api/v1/tenures/${tenureId}/holding-snapshots`);
  },

  async getTenureMemberSnapshots(tenureId: number): Promise<MemberSnapshotOut[]> {
    return request<MemberSnapshotOut[]>(`/api/v1/tenures/${tenureId}/member-snapshots`);
  },
};
