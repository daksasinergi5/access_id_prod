import { desc } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { MediaManager } from "@/components/admin/MediaManager";

export default async function AdminMediaPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.MEDIA_MANAGE)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied.
      </div>
    );
  }

  const assets = await db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt));

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Assets / Media Library
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Media Library</h1>
        <p className="text-sm text-muted">
          Upload validated event photography, logos (SVG sanitized), videos, and documents with
          bilingual alt text. Assets in active use are protected against accidental deletion.
        </p>
      </header>

      <MediaManager initialAssets={assets} />
    </div>
  );
}
