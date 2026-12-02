import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roles, users } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { UsersManager } from "@/components/admin/UsersManager";

export default async function AdminUsersPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.USERS_MANAGE)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied: User & RBAC management is restricted to Super Admin.
      </div>
    );
  }

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      roleSlug: roles.slug,
      roleName: roles.name,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .orderBy(desc(users.createdAt));

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Administration / RBAC
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Users & Role Access</h1>
        <p className="text-sm text-muted">
          Internal CMS accounts are created exclusively by Super Admin invitation. Permissions are
          enforced server-side on every endpoint.
        </p>
      </header>

      <UsersManager
        initialUsers={rows.map((r) => ({
          id: r.id,
          email: r.email,
          name: r.name,
          roleSlug: r.roleSlug,
          roleName: r.roleName,
          isActive: r.isActive,
          lastLoginAt: r.lastLoginAt ? r.lastLoginAt.toISOString() : null,
        }))}
        currentUserId={user.id}
      />
    </div>
  );
}
