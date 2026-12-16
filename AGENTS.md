<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Access Indonesia Digital Platform

Bilingual corporate editorial website (`/[locale]/*`, ID & EN) and custom RBAC Content Management System (`/admin/*`) built as a modular monolith.

## Technology Stack

- **Framework**: Next.js 16.4.6 (App Router, Turbopack, `src/proxy.ts`), React 19.3, TypeScript strict mode
- **Styling & Fonts**: Tailwind CSS v4 (`@tailwindcss/turbopack`), self-hosted `@fontsource-variable/space-grotesk` & `@fontsource-variable/inter`, `react-icons/hi2`
- **Motion**: Lenis smooth scroll (public site only) + CSS transitions (`prefers-reduced-motion` compliant)
- **Database & ORM**: PostgreSQL 16 (`docker-compose.yml`) via Drizzle ORM; embedded `@electric-sql/pglite` fallback in `.data/pglite` when `DATABASE_URL` is unset
- **Validation, Auth & PDF**: Zod v4, HttpOnly cookie sessions + `bcryptjs` + server-side RBAC, `pdf-lib`
- **Testing**: Vitest (`tests/*.test.ts`, isolated in-memory PGlite via `vitest.config.ts`)

## Environment Setup

```bash
npm install
cp .env.example .env          # Optional: set DATABASE_URL for Docker/external Postgres
docker compose up -d          # Optional: starts PostgreSQL 16 on port 5432
npm run db:seed               # Bootstraps schema, seeds draft CMS data, generates PDF
npm run dev                   # Starts local dev server on http://localhost:3000
```

## Commands

### File-Scoped (Preferred - Fast Feedback)
```bash
npx vitest run tests/core.test.ts
npx vitest run -t "RBAC Permission Matrix"
npx eslint src/components/public/SiteHeader.tsx
npm run typecheck
```

### Full Suite (Before Merge or When Requested)
```bash
npm run typecheck && npm test && npm run lint && npm run build
npm run db:seed
```

## Project Structure

- `src/proxy.ts` - Next.js 16 request proxy (locale routing `/id` & `/en`, 301 redirects, `noindex` on `/admin`)
- `src/app/[locale]/` - Bilingual public website pages (server components reading published CMS data only)
- `src/app/admin/` - Internal CMS login and role-gated dashboard modules (all `force-dynamic`)
- `src/app/api/` - Public RFP/PDF endpoints and RBAC-protected `/api/admin/*` route handlers
- `src/components/public/` & `src/components/admin/` - Separate visual systems (`--radius-public: 2px` vs `--radius-admin: 8px`)
- `src/components/motion/` - Lenis `SmoothScrollProvider`, `EditorialReveal`, `BackToTopButton`
- `src/db/schema/index.ts` & `src/db/bootstrap.ts` - 24 PostgreSQL tables and idempotent DDL
- `src/modules/auth/` - RBAC permission matrix (`permissions.ts`) and session/audit helpers (`session.ts`)
- `src/modules/content/queries.ts` - Public read layer enforcing draft-vs-published isolation
- `src/lib/` - `validation.ts` (Zod), `storage.ts` (server uploads + SVG sanitizer), `format.ts` (client-safe), `rate-limit.ts`, `email.ts`, `i18n.ts`
- `public/brand/` - Official logos (`logo-fc.png`, `logo-wh.png`); `public/media/dev/` - temporary dev visuals
- `docs/DEPLOYMENT.md` - Deployment, PostgreSQL backup/restore, and Section 28 pre-launch checklist

## Code Patterns

### Good Patterns
- Public queries: `src/modules/content/queries.ts` (filters strictly `status = 'published'` and non-null `publishedContent`)
- RBAC API handlers: `src/app/api/admin/clients/route.ts` (`requireApiPermission`, audit log, `revalidatePath`)
- Accessible modal dialogs: `src/components/public/GalleryLightboxGrid.tsx` (`<dialog closedby="any">` + Safari fallback)
- Client/server boundary: pure helpers in `src/lib/format.ts`; Node `fs` helpers stay strictly in `src/lib/storage.ts`

### Avoid These
- Never use `require.main === module` in files imported by Next.js (breaks Turbopack ESM; put CLI entrypoints in `*-cli.ts`)
- Never put `h-full` (`height: 100%`) on `<html>` (breaks Lenis max scroll calculation)
- Never render draft projects, unverified claims, or unapproved testimonials on public pages
- Never use em dashes (`—`) in UI copy or decorative emojis in headings/buttons
- Never hardcode secrets, credentials, or production phone/address data in code or docs

## Security & Secrets

- Secrets live only in local `.env` (gitignored) or deployment secret managers, never in Git or `AGENTS.md`.
- Required env keys for demo (structure only, see `.env.example`): `DATABASE_URL`, `AUTH_SECRET` (full local, no S3; optional: `NEXT_PUBLIC_SITE_URL`).
- Enforce authentication and `requireApiPermission(...)` server-side on every `/api/admin/*` route; never trust client-side role checks alone.
- Sanitize SVG uploads (`sanitizeSvg`) and validate MIME/size limits before writing to storage.

## Permissions

### Allowed Without Prompting
- Read files, inspect directory structure, check `node_modules/next/dist/docs/`
- Run file-scoped ESLint, `npm run typecheck`, and targeted Vitest files

### Require Approval First
- Installing or removing npm packages (`npm install`, `npm uninstall`)
- Git commits, pushes, branch resets, or destructive file/database deletions
- Modifying production infrastructure, Docker volumes, or deployment configs

## Escape Hatches & Modular Rules

- If requirements conflict with brand/content verification rules or tests fail repeatedly, stop and ask for clarification.
- Domain rules & runbooks live in `.agent/`:
  - Brand & UI standards: `.agent/rules/design-system.md`
  - CMS RBAC & content integrity: `.agent/rules/cms-security-and-content.md`
  - Next.js 16 & Drizzle/PGlite gotchas: `.agent/rules/nextjs16-and-db.md`
  - Adding a CMS module: `.agent/skills/add-cms-module/SKILL.md`
  - Pre-release verification: `.agent/skills/release-check/SKILL.md`
