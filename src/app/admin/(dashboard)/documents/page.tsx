import { desc } from "drizzle-orm";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { DocumentsManager } from "@/components/admin/DocumentsManager";

export default async function AdminDocumentsPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.MEDIA_MANAGE)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied.
      </div>
    );
  }

  const docs = await db.select().from(documents).orderBy(desc(documents.publishedAt));

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Assets / Company Profile PDF
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Documents & PDF Versions</h1>
        <p className="text-sm text-muted">
          Upload official PDF versions, toggle the active Company Profile, and monitor verified
          downloads.
        </p>
      </header>

      <DocumentsManager
        initialDocs={docs.map((d) => ({
          id: d.id,
          titleId: d.titleId,
          version: d.version,
          language: d.language,
          fileName: d.fileName,
          fileSizeBytes: d.fileSizeBytes,
          pageCount: d.pageCount,
          isActive: d.isActive,
          downloadCount: d.downloadCount,
          publishedAt: d.publishedAt.toISOString(),
        }))}
      />
    </div>
  );
}
