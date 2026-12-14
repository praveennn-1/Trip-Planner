# Phase 2 Walkthrough: Auth + RBAC

## Built
- `server/src/models/User.ts`, `RefreshToken.ts`, `AuditLog.ts`: User accounts with `user | editor | admin` roles, `en | ta | hi` language & home-city preferences, wishlist references, refresh token family tracking, and audit logs.
- `server/src/middleware/auth.ts` & `csrf.ts`: JWT access verification, `requireRole(...)` RBAC guard, and double-submit CSRF protection (`by_csrf` cookie + `x-csrf-token` header).
- `server/src/services/authService.ts` & `routes/auth.ts`: Registration, login (`bcrypt`), `httpOnly` refresh token rotation with reuse detection (revokes entire token family), logout, and Google OAuth 2.0 endpoints.
- `server/src/routes/users.ts`: Profile/preferences update, GDPR JSON export (`GET /api/v1/users/me/export`), and self-service account deletion (`DELETE /api/v1/users/me`).

## How to Run
```bash
npm test --workspace=server
```

## Verified
- `npm run typecheck` and `npm run lint`: 0 errors.
- `server/src/__tests__/auth.test.ts`: Verified registration, login, CSRF enforcement, refresh rotation, token reuse family revocation, `user`/`editor`/`admin` RBAC, preference updates, GDPR export, and account deletion.

## Known Gaps
- Google OAuth callback requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env` for live Google sign-in (returns explicit `503 GOOGLE_OAUTH_UNCONFIGURED` when unset).
