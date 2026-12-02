import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contentRevisions, projectCategories, projects } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { ProjectsManager } from "@/components/admin/ProjectsManager";

export default async function AdminProjectsPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.CONTENT_EDIT)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied: Project management requires Content Edit permission.
      </div>
    );
  }

  const [projRows, catRows, revRows] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.sortOrder), desc(projects.createdAt)),
    db.select().from(projectCategories).orderBy(asc(projectCategories.sortOrder)),
    db
      .select()
      .from(contentRevisions)
      .where(eq(contentRevisions.entityType, "project"))
      .orderBy(desc(contentRevisions.createdAt))
      .limit(30),
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Content / Portfolio
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Projects & Case Studies</h1>
        <p className="text-sm text-muted">
          Create drafts, verify claims, publish approved case studies, and restore historical
          revisions. Draft projects remain hidden from the public portfolio.
        </p>
      </header>

      <ProjectsManager
        initialProjects={projRows.map((p) => ({
          id: p.id,
          slug: p.slug,
          year: p.year,
          location: p.location,
          clientDisplayName: p.clientDisplayName,
          categoryId: p.categoryId,
          isFeatured: p.isFeatured,
          isVerified: p.isVerified,
          verificationNote: p.verificationNote,
          status: p.status,
          hasUnpublishedChanges: p.hasUnpublishedChanges,
          draftContent: p.draftContent,
        }))}
        categories={catRows.map((c) => ({ id: c.id, nameId: c.nameId }))}
        revisions={revRows.map((r) => ({
          id: r.id,
          entityId: r.entityId,
          versionNumber: r.versionNumber,
          changeNote: r.changeNote,
          createdAt: r.createdAt.toISOString(),
        }))}
        canCreate={hasPermission(user.permissions, PERMISSIONS.CONTENT_CREATE)}
        canPublish={hasPermission(user.permissions, PERMISSIONS.CONTENT_PUBLISH)}
      />
    </div>
  );
}
