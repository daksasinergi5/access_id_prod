import { asc } from "drizzle-orm";
import { db } from "@/db";
import { services } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { ServicesManager } from "@/components/admin/ServicesManager";

export default async function AdminServicesPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.CONTENT_EDIT)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied: Service management requires Content Edit permission.
      </div>
    );
  }

  const rows = await db.select().from(services).orderBy(asc(services.sortOrder));

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Content / Services
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Services Management</h1>
        <p className="text-sm text-muted">
          Edit bilingual copy and publishing state for Access Indonesia&apos;s seven core practice areas.
        </p>
      </header>

      <ServicesManager
        initialServices={rows.map((r) => ({
          id: r.id,
          slug: r.slug,
          sortOrder: r.sortOrder,
          status: r.status,
          hasUnpublishedChanges: r.hasUnpublishedChanges,
          draftContent: r.draftContent,
        }))}
        canPublish={hasPermission(user.permissions, PERMISSIONS.CONTENT_PUBLISH)}
      />
    </div>
  );
}
