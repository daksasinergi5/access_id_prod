import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contentRevisions, pageSections } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { pageSectionUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; sectionId: string }> },
) {
  const body = await request.json();
  const parsed = pageSectionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid section update payload." }, { status: 400 });
  }

  const requiredPerm =
    parsed.data.action === "publish"
      ? PERMISSIONS.CONTENT_PUBLISH
      : PERMISSIONS.CONTENT_EDIT;

  const auth = await requireApiPermission(requiredPerm);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { slug, sectionId } = await context.params;
  const [existing] = await db
    .select()
    .from(pageSections)
    .where(eq(pageSections.id, sectionId))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Section not found." }, { status: 404 });
  }

  const nextDraft = parsed.data.draftData ?? existing.draftData;
  const isPublish = parsed.data.action === "publish";

  const [updated] = await db
    .update(pageSections)
    .set({
      isVisible: parsed.data.isVisible ?? existing.isVisible,
      sortOrder: parsed.data.sortOrder ?? existing.sortOrder,
      layoutVariant: parsed.data.layoutVariant ?? existing.layoutVariant,
      draftData: nextDraft,
      publishedData: isPublish ? nextDraft : existing.publishedData,
      hasUnpublishedChanges: !isPublish,
      updatedBy: auth.user.id,
      updatedAt: new Date(),
    })
    .where(eq(pageSections.id, sectionId))
    .returning();

  const [latestRev] = await db
    .select({ versionNumber: contentRevisions.versionNumber })
    .from(contentRevisions)
    .where(eq(contentRevisions.entityId, sectionId))
    .orderBy(desc(contentRevisions.versionNumber))
    .limit(1);

  await db.insert(contentRevisions).values({
    entityType: "page_section",
    entityId: sectionId,
    versionNumber: (latestRev?.versionNumber || 0) + 1,
    snapshot: {
      isVisible: updated.isVisible,
      sortOrder: updated.sortOrder,
      layoutVariant: updated.layoutVariant,
      data: nextDraft,
      published: isPublish,
    },
    changeNote:
      parsed.data.changeNote ||
      (isPublish ? "Published section revision" : "Saved draft revision"),
    createdBy: auth.user.id,
  });

  await recordAuditLog({
    actor: auth.user,
    action: isPublish ? "page_section.publish" : "page_section.save_draft",
    entityType: "page_section",
    entityId: sectionId,
    details: { pageSlug: slug, sectionKey: existing.sectionKey },
  });

  if (isPublish) {
    revalidatePath("/id", "layout");
    revalidatePath("/en", "layout");
  }

  return NextResponse.json({ section: updated });
}
