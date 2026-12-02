---
name: add-cms-module
description: >-
  Use this skill when adding a new CMS entity, content type, or admin dashboard module
  to the Access Indonesia platform.
---

# Add a CMS Module

Follow this checklist in order so every new CMS feature maintains PostgreSQL parity, server-side RBAC, draft isolation, and audit logging.

## Steps

1. **Database Schema & Bootstrap**
   - Add the `pgTable` definition in `src/db/schema/index.ts` (UUID PK, `createdAt`, `updatedAt`, `status` if publishable, bilingual fields or localized JSONB).
   - Mirror the exact `CREATE TABLE IF NOT EXISTS` DDL in `src/db/bootstrap.ts`.

2. **Validation & Permissions**
   - Add Zod input schemas in `src/lib/validation.ts`.
   - Reuse existing permissions in `src/modules/auth/permissions.ts` or add a new permission key and map it to `ROLE_DEFINITIONS` + `PERMISSION_CATALOG`.

3. **API Route Handler**
   - Create `src/app/api/admin/<module>/route.ts`.
   - Enforce `requireApiPermission(...)` on every HTTP verb before reading/writing data.
   - Record mutations with `recordAuditLog(...)` and call `revalidatePath("/id", "layout")` + `revalidatePath("/en", "layout")` on publish changes.

4. **CMS Workspace UI**
   - Add the server page `src/app/admin/(dashboard)/<module>/page.tsx` with `requireAuthPage()` and permission check.
   - Build the interactive client workspace in `src/components/admin/<Module>Manager.tsx` with loading, empty, and error states.
   - Register the route under the appropriate domain group in `NAV_GROUPS` inside `src/components/admin/AdminShell.tsx` with a `react-icons/hi2` icon.

5. **Verification**
   - Add unit/integration assertions in `tests/core.test.ts` (RBAC + draft isolation).
   - Run `npm run typecheck && npx vitest run tests/core.test.ts`.
