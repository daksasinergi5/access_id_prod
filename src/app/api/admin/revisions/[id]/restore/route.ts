import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  contentRevisions,
  pageSections,
  projects,
  services,
  type ProjectContentBundle,
  type ServiceContentBundle,
} from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiPermission(PERMISSIONS.CONTENT_PUBLISH);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { id } = await context.params;
  const [rev] = await db
    .select()
    .from(contentRevisions)
    .where(eq(contentRevisions.id, id))
    .limit(1);

  if (!rev) {
    return NextResponse.json({ error: "Revision not found." }, { status: 404 });
  }

  const snap = rev.snapshot;

  if (rev.entityType === "project" && snap.content) {
    await db
      .update(projects)
      .set({
        draftContent: snap.content as ProjectContentBundle,
        hasUnpublishedChanges: true,
        updatedBy: auth.user.id,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, rev.entityId));
  } else if (rev.entityType === "service" && snap.content) {
    await db
      .update(services)
      .set({
        draftContent: snap.content as ServiceContentBundle,
        hasUnpublishedChanges: true,
        updatedBy: auth.user.id,
        updatedAt: new Date(),
      })
      .where(eq(services.id, rev.entityId));
  } else if (rev.entityType === "page_section" && snap.data) {
    await db
      .update(pageSections)
      .set({
        draftData: snap.data as Record<string, unknown>,
        hasUnpublishedChanges: true,
        updatedBy: auth.user.id,
        updatedAt: new Date(),
      })
      .where(eq(pageSections.id, rev.entityId));
  }

  await recordAuditLog({
    actor: auth.user,
    action: "revision.restore",
    entityType: rev.entityType,
    entityId: rev.entityId,
    details: { restoredVersion: rev.versionNumber },
  });

  revalidatePath("/admin", "layout");
  return NextResponse.json({ ok: true, restoredVersion: rev.versionNumber });
}
