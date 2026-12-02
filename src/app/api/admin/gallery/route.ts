import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { galleryAlbums, galleryItems, mediaAssets } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const [albums, items] = await Promise.all([
    db.select().from(galleryAlbums).orderBy(asc(galleryAlbums.sortOrder)),
    db
      .select({
        id: galleryItems.id,
        albumId: galleryItems.albumId,
        mediaId: galleryItems.mediaId,
        titleId: galleryItems.titleId,
        titleEn: galleryItems.titleEn,
        location: galleryItems.location,
        year: galleryItems.year,
        status: galleryItems.status,
        url: mediaAssets.url,
      })
      .from(galleryItems)
      .innerJoin(mediaAssets, eq(galleryItems.mediaId, mediaAssets.id))
      .orderBy(asc(galleryItems.sortOrder)),
  ]);
  return NextResponse.json({ albums, items });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.MEDIA_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const body = await request.json();

  if (body.kind === "album") {
    const nameId = String(body.nameId || "").trim();
    const nameEn = String(body.nameEn || nameId).trim();
    const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (!slug) {
      return NextResponse.json({ error: "Album name is required." }, { status: 400 });
    }
    const [created] = await db
      .insert(galleryAlbums)
      .values({ slug, nameId, nameEn, status: "published" })
      .returning();

    await recordAuditLog({
      actor: auth.user,
      action: "gallery.create_album",
      entityType: "gallery_album",
      entityId: created.id,
    });
    revalidatePath("/id/gallery");
    revalidatePath("/en/gallery");
    return NextResponse.json({ album: created }, { status: 201 });
  }

  const [created] = await db
    .insert(galleryItems)
    .values({
      albumId: body.albumId,
      mediaId: body.mediaId,
      titleId: String(body.titleId || "").trim(),
      titleEn: String(body.titleEn || body.titleId || "").trim(),
      captionId: String(body.captionId || ""),
      captionEn: String(body.captionEn || ""),
      location: String(body.location || "Indonesia"),
      year: Number(body.year) || new Date().getFullYear(),
      status: "published",
    })
    .returning();

  await recordAuditLog({
    actor: auth.user,
    action: "gallery.create_item",
    entityType: "gallery_item",
    entityId: created.id,
  });

  revalidatePath("/id/gallery");
  revalidatePath("/en/gallery");
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.MEDIA_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Item id is required." }, { status: 400 });

  await db.delete(galleryItems).where(eq(galleryItems.id, id));
  revalidatePath("/id/gallery");
  revalidatePath("/en/gallery");
  return NextResponse.json({ ok: true });
}
