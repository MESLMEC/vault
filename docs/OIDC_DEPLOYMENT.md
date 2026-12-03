# OIDC deployment checklist

Frontend uses Authorization Code + PKCE as a public client. It has no client secret and sends the **access token** as the API bearer token. Backend remains authorization authority.

## Match frontend and backend settings

Set frontend build-time variables:

| Frontend | Must match / purpose |
|---|---|
| `VITE_OIDC_ISSUER` | Exact issuer URL configured as backend `MESL_OIDC_ISSUER` |
| `VITE_OIDC_CLIENT_ID` | Public SPA client ID |
| `VITE_OIDC_REDIRECT_URI` | Registered HTTPS callback, typically `https://vault.example.edu/auth/callback` |
| `VITE_OIDC_POST_LOGOUT_URI` | Registered post-logout URL, typically the app origin |
| `VITE_API_URL` | Production API origin; configure backend CORS for frontend origin |
| `VITE_OIDC_ROLES_CLAIM` | Exact backend `MESL_OIDC_ROLES_CLAIM` |
| `VITE_OIDC_ROLE_ORG_ID` | Exact backend `MESL_OIDC_ORG_ID` for UI role hints |
| `VITE_OIDC_SCOPE` | At least `openid profile email`; add provider scopes only when required |

Backend also requires `MESL_OIDC_AUDIENCE`. Configure the provider's access token audience to include it and set frontend `VITE_OIDC_RESOURCE` only when the provider requires an RFC 8707 resource indicator. Do not assume client ID and API audience are interchangeable.

For current ZITADEL configuration, backend expects:

- Audience: finance project ID.
- Role claim: `urn:zitadel:iam:org:project:{finance-project-id}:roles`.
- Claim shape: role name → organization ID → domain, for example `treasurer → {org-id: "mesl.example"}`.
- Frontend role claim and organization ID must match backend values above.
- Keep **Assert Roles on Authentication** enabled and enable the application option that adds roles to the **access token**. ID-token/UserInfo roles can inform display, but cannot authorize API calls.

The frontend shows the treasurer shell only when the configured role is present in the access token. ID-token-only roles produce a specific diagnostic, not a misleading finance shell.

## Identity provider setup

- Register authorization-code flow with PKCE; do not configure a client secret for this SPA.
- Register exact callback and logout URLs for each environment. Use HTTPS outside local development.
- Grant the provider's `openid`, `profile`, and `email` scopes; backend first-login provisioning requires a non-empty UserInfo `name`.
- Assign `member` or `treasurer` in the finance project's accepted organization.
- After changes, sign out/in and inspect only the access-token claim keys/shape (never share the raw token).

## Member onboarding and identity repair

- Normal onboarding: member signs in once. Backend JIT creates an identity-linked member with no membership period; treasurer then starts the period from the agreed joining date.
- Pre-provisioning: treasurer may add a member with their stable OIDC `sub` in **Campus identity subject**. Do not use email or username.
- If first login created a duplicate member, open member editor → **Identities**, move the `(issuer, subject)` pair to the keeper member, then delete the empty duplicate. Backend rejects deletion while any records still reference it.
- Member page is read-only and calls only `/api/v1/me/standing`, `/me/transactions`, and `/me/loans`.

## Release gate

1. Configure production frontend and backend variables; apply database migrations and verify backend health.
2. Verify CORS allows the deployed frontend origin and required methods/headers.
3. Sign in with a treasurer account. Confirm access token has the expected audience and project-scoped role grant; confirm finance reads and one permitted write.
4. Sign in with a member account. Confirm only own `/me/*` data loads and a write is refused by backend with 403.
5. Test identity repair only on a safe duplicate in a non-production environment first.
6. Confirm no secrets are present in frontend build variables, browser storage exports, or logs. Never paste bearer tokens into tickets/chat.
