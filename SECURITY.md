# SECURITY.md — Tech Titans Student Portal (TTSP)

Baseline: OWASP ASVS Level 2, OWASP Top 10, NIST CSF 2.0.

## Authentication & Sessions
- Google OAuth via Supabase Auth only (`@supabase/ssr` with HttpOnly, Secure, SameSite cookies).
- Always verify sessions server-side via `supabase.auth.getUser()` — never trust `getSession()`.
- Invite / approval gate: uninvited users land on `/pending` and cannot read or mutate domain tables.
- Open-redirect protection on `/auth/callback`: `next` must start with `/` and not `//` or contain `\`.

## Authorization (RLS + Server RBAC)
- Deny by default. Every table in `public` has Row-Level Security enabled with explicit role-scoped policies.
- Trigger `prevent_client_profile_escalation` blocks client updates to `profiles.role`, `profiles.status`, and `profiles.student_code`.
- `SUPABASE_SERVICE_ROLE_KEY` is strictly isolated inside `lib/supabase/admin.ts` guarded by `import "server-only"`.
- Mutating route handlers validate inputs via Zod `.strict()` schemas, check origin headers, enforce RBAC, and record append-only `audit_events`.

## Files & Storage
- Private buckets only (`avatars`, `materials`, `submissions`, `certificates`).
- Signed URLs issued only after authorization checks.
- File magic-byte validation, size caps, random UUID keys.

## Headers & Transport
- Strict CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS, `X-Frame-Options: DENY`.

## Auditability
- `audit_events` is append-only (no UPDATE or DELETE policy for any role, including `super_admin`).
- IP addresses and User-Agents are SHA-256 hashed with `AUDIT_HASH_SALT` before storage.
