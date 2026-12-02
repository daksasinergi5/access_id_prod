import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contentRevisions, services } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { serviceUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const rows = await db.select().from(services).orderBy(asc(services.sortOrder));
  return NextResponse.json({ services: rows });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const serviceId = body.id as string;
  if (!serviceId) {
    return NextResponse.json({ error: "Service id is required." }, { status: 400 });
  }

  const parsed = serviceUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid service payload." }, { status: 400 });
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
  const [existing] = await db
    .select()
    .from(services)
    .where(eq(services.id, serviceId))
    .limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const nextDraft = parsed.data.draftContent ?? existing.draftContent;
  const isPublish = parsed.data.action === "publish";

  const [updated] = await db
    .update(services)
    .set({
      sortOrder: parsed.data.sortOrder ?? existing.sortOrder,
      coverMediaId:
        parsed.data.coverMediaId !== undefined
          ? parsed.data.coverMediaId
          : existing.coverMediaId,
      draftContent: nextDraft,
      publishedContent: isPublish ? nextDraft : existing.publishedContent,
      status: isPublish
        ? "published"
        : parsed.data.action === "submit_review"
          ? "in_review"
          : existing.status,
      hasUnpublishedChanges: !isPublish,
      publishedAt: isPublish ? new Date() : existing.publishedAt,
      updatedBy: auth.user.id,
      updatedAt: new Date(),
    })
    .where(eq(services.id, serviceId))
    .returning();

  const [latestRev] = await db
    .select({ versionNumber: contentRevisions.versionNumber })
    .from(contentRevisions)
    .where(eq(contentRevisions.entityId, serviceId))
    .orderBy(desc(contentRevisions.versionNumber))
    .limit(1);

  await db.insert(contentRevisions).values({
    entityType: "service",
    entityId: serviceId,
    versionNumber: (latestRev?.versionNumber || 0) + 1,
    snapshot: { content: nextDraft, status: updated.status },
    changeNote:
      parsed.data.changeNote ||
      (isPublish ? "Published service update" : "Saved service draft"),
    createdBy: auth.user.id,
  });

  await recordAuditLog({
    actor: auth.user,
    action: isPublish ? "service.publish" : "service.save_draft",
    entityType: "service",
    entityId: serviceId,
    details: { slug: existing.slug },
  });

  if (isPublish) {
    revalidatePath("/id/services", "layout");
    revalidatePath("/en/services", "layout");
    revalidatePath("/id");
    revalidatePath("/en");
  }

  return NextResponse.json({ service: updated });
}
