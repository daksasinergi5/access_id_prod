import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contentRevisions, pages, pageSections } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { PageBuilderClient } from "@/components/admin/PageBuilderClient";

export default async function AdminPagesPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.CONTENT_EDIT)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied: Pages management requires Content Edit access.
      </div>
    );
  }

  const [homePage] = await db.select().from(pages).where(eq(pages.slug, "home")).limit(1);
  const sections = homePage
    ? await db
        .select()
        .from(pageSections)
        .where(eq(pageSections.pageId, homePage.id))
        .orderBy(asc(pageSections.sortOrder))
    : [];

  const revRows = await db
    .select()
    .from(contentRevisions)
    .where(eq(contentRevisions.entityType, "page_section"))
    .orderBy(desc(contentRevisions.createdAt))
    .limit(30);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Pages / Homepage Builder
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Edit Homepage</h1>
        <p className="text-sm text-muted">
          Structured block editor. Editors save drafts without altering live production until a
          Reviewer or Super Admin publishes changes.
        </p>
      </header>

      <PageBuilderClient
        pageSlug="home"
        initialSections={sections.map((s) => ({
          id: s.id,
          sectionKey: s.sectionKey,
          sectionType: s.sectionType,
          layoutVariant: s.layoutVariant,
          sortOrder: s.sortOrder,
          isVisible: s.isVisible,
          draftData: s.draftData,
          publishedData: s.publishedData,
          hasUnpublishedChanges: s.hasUnpublishedChanges,
        }))}
        revisions={revRows.map((r) => ({
          id: r.id,
          entityId: r.entityId,
          versionNumber: r.versionNumber,
          changeNote: r.changeNote,
          createdAt: r.createdAt.toISOString(),
        }))}
        canPublish={hasPermission(user.permissions, PERMISSIONS.CONTENT_PUBLISH)}
      />
    </div>
  );
}
