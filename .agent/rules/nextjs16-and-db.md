# Next.js 16 & PostgreSQL/Drizzle Conventions

## Next.js 16 App Router Rules

- Read `node_modules/next/dist/docs/` before adopting unfamiliar Next.js 16 APIs.
- Request interception lives in `src/proxy.ts` exporting `proxy(request: NextRequest)` (Next.js 16 replacement for `middleware.ts`).
- `next.config.ts` must keep `serverExternalPackages: ["@electric-sql/pglite", "pg"]` so Turbopack does not bundle PGlite WASM path resolution.
- Authenticated CMS layouts/pages (`/admin/*`) must export `const dynamic = "force-dynamic"` so auth cookie checks never get statically cached.
- Keep `src/app/` as the sole App Router root; never re-introduce a root `app/` directory.

## Server vs Client Boundaries

- Default to Server Components; add `"use client"` only for interactive forms, dialogs, filters, and Lenis scroll bindings.
- Never import Node built-ins (`fs`, `path`, `crypto`) from modules imported by Client Components. Put pure formatting/validation helpers in client-safe files like `src/lib/format.ts`.
- Never place `if (require.main === module)` inside modules imported by Next.js routes or `queries.ts` (causes `ReferenceError: module is not defined` under Turbopack ESM). Put CLI entrypoints in dedicated `*-cli.ts` files (`src/db/seed/cli.ts`, `src/db/bootstrap-cli.ts`).

## Database & Migrations

- Keep Drizzle schema (`src/db/schema/index.ts`) and idempotent bootstrap DDL (`src/db/bootstrap.ts`) strictly in sync when adding tables or columns.
- PostgreSQL 13+ built-in `gen_random_uuid()` is used instead of `CREATE EXTENSION pgcrypto` so both PostgreSQL 16 and PGlite work identically.
- Call `closeDb()` at the end of CLI scripts so PGlite flushes and removes `postmaster.pid` cleanly.
- Unit/integration tests run against isolated in-memory PGlite (`PGLITE_DATA_DIR=memory://` in `vitest.config.ts`).
