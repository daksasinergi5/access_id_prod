import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  contentRevisions,
  projects,
  projectServices,
  type ProjectContentBundle,
} from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { projectCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const rows = await db
    .select()
    .from(projects)
    .orderBy(asc(projects.sortOrder), desc(projects.createdAt));
  return NextResponse.json({ projects: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.CONTENT_CREATE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const body = await request.json();
  const parsed = projectCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid project payload.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const [created] = await db
    .insert(projects)
    .values({
      slug: data.slug,
      categoryId: data.categoryId ?? null,
      clientId: data.clientId ?? null,
      clientDisplayName: data.clientDisplayName,
      year: data.year,
      location: data.location,
      coverMediaId: data.coverMediaId ?? null,
      isFeatured: data.isFeatured,
      isVerified: data.isVerified,
      verificationNote: data.verificationNote,
      status: "draft",
      draftContent: data.draftContent as ProjectContentBundle,
      publishedContent: null,
      hasUnpublishedChanges: true,
      createdBy: auth.user.id,
      updatedBy: auth.user.id,
    })
    .returning();

  for (const serviceId of data.serviceIds) {
    await db
      .insert(projectServices)
      .values({ projectId: created.id, serviceId })
      .onConflictDoNothing();
  }

  await db.insert(contentRevisions).values({
    entityType: "project",
    entityId: created.id,
    versionNumber: 1,
    snapshot: { status: "draft", content: data.draftContent },
    changeNote: "Created project draft",
    createdBy: auth.user.id,
  });

  await recordAuditLog({
    actor: auth.user,
    action: "project.create",
    entityType: "project",
    entityId: created.id,
    details: { slug: created.slug },
  });

  return NextResponse.json({ project: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const id = body.id as string;
  const action = (body.action as "save_draft" | "publish" | "unpublish") || "save_draft";

  if (!id) {
    return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  }

  const requiredPerm =
    action === "publish" || action === "unpublish"
      ? PERMISSIONS.CONTENT_PUBLISH
      : PERMISSIONS.CONTENT_EDIT;

  const auth = await requireApiPermission(requiredPerm);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const [existing] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const nextDraft = (body.draftContent as ProjectContentBundle) ?? existing.draftContent;
  const isPublish = action === "publish";
  const isUnpublish = action === "unpublish";

  const [updated] = await db
    .update(projects)
    .set({
      clientDisplayName: body.clientDisplayName ?? existing.clientDisplayName,
      year: typeof body.year === "number" ? body.year : existing.year,
      location: body.location ?? existing.location,
      isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : existing.isFeatured,
      isVerified: typeof body.isVerified === "boolean" ? body.isVerified : existing.isVerified,
      verificationNote: body.verificationNote ?? existing.verificationNote,
      categoryId: body.categoryId !== undefined ? body.categoryId : existing.categoryId,
      coverMediaId: body.coverMediaId !== undefined ? body.coverMediaId : existing.coverMediaId,
      draftContent: nextDraft,
      publishedContent: isPublish
        ? nextDraft
        : isUnpublish
          ? null
          : existing.publishedContent,
      status: isPublish ? "published" : isUnpublish ? "draft" : existing.status,
      hasUnpublishedChanges: !isPublish,
      publishedAt: isPublish ? new Date() : existing.publishedAt,
      updatedBy: auth.user.id,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, id))
    .returning();

  const [latestRev] = await db
    .select({ versionNumber: contentRevisions.versionNumber })
    .from(contentRevisions)
    .where(eq(contentRevisions.entityId, id))
    .orderBy(desc(contentRevisions.versionNumber))
    .limit(1);

  await db.insert(contentRevisions).values({
    entityType: "project",
    entityId: id,
    versionNumber: (latestRev?.versionNumber || 0) + 1,
    snapshot: { status: updated.status, content: nextDraft },
    changeNote:
      body.changeNote ||
      (isPublish
        ? "Published project case study"
        : isUnpublish
          ? "Moved project back to draft"
          : "Saved draft revision"),
    createdBy: auth.user.id,
  });

  await recordAuditLog({
    actor: auth.user,
    action: `project.${action}`,
    entityType: "project",
    entityId: id,
    details: { slug: existing.slug },
  });

  if (isPublish || isUnpublish) {
    revalidatePath("/id/works", "layout");
    revalidatePath("/en/works", "layout");
    revalidatePath("/id");
    revalidatePath("/en");
  }

  return NextResponse.json({ project: updated });
}
