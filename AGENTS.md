# AGENTS.md — Tech Titans Student Portal

You are building TTSP exactly as described in PRD.md. Read PRD.md and SECURITY.md before every task.

## Non-negotiable rules
1. Never invent content. No lorem ipsum, fake students, fake charts, fake courses, or demo numbers in any user-visible screen. If data is missing, render a designed empty state and list the missing item in TODO_OWNER.md.
2. Never expose the Supabase service-role key to the client. Server-only modules must `import "server-only"`.
3. Every new table ships in a migration with RLS enabled, policies, and an authorization test. No exceptions.
4. Every mutating endpoint: authenticate -> authorize -> validate with Zod `.strict()` -> execute -> audit -> respond with the standard error envelope.
5. Never trust client-supplied roles, user IDs, or tenant/cohort IDs. Derive identity from the session.
6. Follow the design system: brand tokens only, no neon, no RGB spheres, no emoji icons, Lucide icons only, Outfit/Inter fonts.
7. All motion uses `lib/motion.ts` tokens and respects `prefers-reduced-motion`.
8. No new dependency without noting why in the PR and running `npm audit`.
9. TypeScript strict; no `any` without a justified comment; no `// @ts-ignore`.
10. Do not edit applied migrations; add new ones.

## Workflow
- Work one phase at a time (PRD §15). Do not start the next phase until gate checks pass.
- Before coding: write a short plan, list files to touch, list security risks.
- After coding: run lint, typecheck, unit, authz tests, e2e for touched flows. Paste results.
- When uncertain about policy/content/visuals: stop and add a question to QUESTIONS.md rather than guessing.

## Definition of done
Feature works for every role it applies to, denies every role it doesn't, has loading/empty/error states, is keyboard accessible, passes axe, has tests, writes audit events where required, and has no console errors.

## Error envelope
`{ "error": { "code": "string", "message": "safe message", "requestId": "uuid" } }`

## Forbidden
Disabling RLS, using the service role in route handlers that serve user-scoped reads, logging tokens/PII, storing files in public buckets, hard-deleting user data, skipping tests "for now".
