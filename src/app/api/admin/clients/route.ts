import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, mediaAssets, testimonials } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const [clientList, testimonialList] = await Promise.all([
    db
      .select({
        id: clients.id,
        slug: clients.slug,
        name: clients.name,
        industryId: clients.industryId,
        industryEn: clients.industryEn,
        logoMediaId: clients.logoMediaId,
        logoUrl: mediaAssets.url,
        websiteUrl: clients.websiteUrl,
        isFeatured: clients.isFeatured,
        isVerified: clients.isVerified,
        verificationNote: clients.verificationNote,
        status: clients.status,
        sortOrder: clients.sortOrder,
      })
      .from(clients)
      .leftJoin(mediaAssets, eq(clients.logoMediaId, mediaAssets.id))
      .orderBy(asc(clients.sortOrder)),
    db.select().from(testimonials).orderBy(asc(testimonials.sortOrder)),
  ]);
  return NextResponse.json({ clients: clientList, testimonials: testimonialList });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.CONTENT_CREATE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const body = await request.json();

  if (body.kind === "testimonial") {
    const [created] = await db
      .insert(testimonials)
      .values({
        clientId: body.clientId || null,
        authorName: String(body.authorName || "").trim(),
        authorRoleId: String(body.authorRoleId || ""),
        authorRoleEn: String(body.authorRoleEn || ""),
        quoteId: String(body.quoteId || ""),
        quoteEn: String(body.quoteEn || ""),
        isApproved: false,
        isVerified: false,
        status: "draft",
        createdBy: auth.user.id,
        updatedBy: auth.user.id,
      })
      .returning();

    await recordAuditLog({
      actor: auth.user,
      action: "testimonial.create",
      entityType: "testimonial",
      entityId: created.id,
    });
    return NextResponse.json({ testimonial: created }, { status: 201 });
  }

  const name = String(body.name || "").trim();
  if (name.length < 2) {
    return NextResponse.json({ error: "Client name is required." }, { status: 400 });
  }
  const slug =
    String(body.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Date.now().toString().slice(-3);

  const [created] = await db
    .insert(clients)
    .values({
      slug,
      name,
      industryId: String(body.industryId || ""),
      industryEn: String(body.industryEn || ""),
      logoMediaId: body.logoMediaId || null,
      websiteUrl: String(body.websiteUrl || ""),
      isFeatured: Boolean(body.isFeatured),
      isVerified: Boolean(body.isVerified),
      verificationNote: String(body.verificationNote || ""),
      status: "draft",
      createdBy: auth.user.id,
      updatedBy: auth.user.id,
    })
    .returning();

  let logoUrl: string | null = null;
  if (created.logoMediaId) {
    const [m] = await db
      .select({ url: mediaAssets.url })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, created.logoMediaId))
      .limit(1);
    logoUrl = m?.url ?? null;
  }

  await recordAuditLog({
    actor: auth.user,
    action: "client.create",
    entityType: "client",
    entityId: created.id,
    details: { name, hasLogo: Boolean(created.logoMediaId) },
  });
  return NextResponse.json({ client: { ...created, logoUrl } }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const isPublishing = body.status === "published" || body.isApproved === true;
  const auth = await requireApiPermission(
    isPublishing ? PERMISSIONS.CONTENT_PUBLISH : PERMISSIONS.CONTENT_EDIT,
  );
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();

  if (body.kind === "testimonial") {
    const [updated] = await db
      .update(testimonials)
      .set({
        isApproved: body.isApproved,
        isVerified: body.isVerified,
        status: body.status,
        updatedBy: auth.user.id,
        updatedAt: new Date(),
      })
      .where(eq(testimonials.id, body.id))
      .returning();

    revalidatePath("/id/clients");
    revalidatePath("/en/clients");
    return NextResponse.json({ testimonial: updated });
  }

  const updates: Partial<typeof clients.$inferInsert> = {
    updatedBy: auth.user.id,
    updatedAt: new Date(),
  };
  if (body.status !== undefined) updates.status = body.status;
  if (body.isVerified !== undefined) updates.isVerified = Boolean(body.isVerified);
  if (body.isFeatured !== undefined) updates.isFeatured = Boolean(body.isFeatured);
  if (body.logoMediaId !== undefined) updates.logoMediaId = body.logoMediaId || null;
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.industryId !== undefined) updates.industryId = String(body.industryId);
  if (body.industryEn !== undefined) updates.industryEn = String(body.industryEn);
  if (body.websiteUrl !== undefined) updates.websiteUrl = String(body.websiteUrl);
  if (body.verificationNote !== undefined) {
    updates.verificationNote = String(body.verificationNote);
  }

  const [updated] = await db
    .update(clients)
    .set(updates)
    .where(eq(clients.id, body.id))
    .returning();

  let logoUrl: string | null = null;
  if (updated?.logoMediaId) {
    const [m] = await db
      .select({ url: mediaAssets.url })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, updated.logoMediaId))
      .limit(1);
    logoUrl = m?.url ?? null;
  }

  await recordAuditLog({
    actor: auth.user,
    action: "client.update",
    entityType: "client",
    entityId: body.id,
    details: { status: updated?.status, logoMediaId: updated?.logoMediaId },
  });

  revalidatePath("/id/clients");
  revalidatePath("/en/clients");
  revalidatePath("/id");
  revalidatePath("/en");
  return NextResponse.json({ client: updated ? { ...updated, logoUrl } : null });
}
