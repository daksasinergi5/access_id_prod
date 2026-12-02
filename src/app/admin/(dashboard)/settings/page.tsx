import { asc } from "drizzle-orm";
import { db } from "@/db";
import { offices, seoMetadata, siteSettings } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { SettingsManager } from "@/components/admin/SettingsManager";

export default async function AdminSettingsPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.SEO_MANAGE)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied.
      </div>
    );
  }

  const [settingRows, officeRows, seoRows] = await Promise.all([
    db.select().from(siteSettings),
    db.select().from(offices).orderBy(asc(offices.sortOrder)),
    db.select().from(seoMetadata).orderBy(asc(seoMetadata.routeKey)),
  ]);

  const brandVal =
    (settingRows.find((s) => s.key === "brand")?.value as Record<string, string>) || {};

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Configuration / SEO & Site Settings
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">SEO & Site Settings</h1>
        <p className="text-sm text-muted">
          Manage bilingual SEO metadata per route, verified Surabaya and Jakarta office details,
          and global contact channels.
        </p>
      </header>

      <SettingsManager
        initialBrand={brandVal}
        initialOffices={officeRows}
        initialSeo={seoRows}
        canManageSettings={hasPermission(user.permissions, PERMISSIONS.SETTINGS_MANAGE)}
      />
    </div>
  );
}
