import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  clients,
  galleryItems,
  mediaAssets,
  projects,
  services,
} from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { saveUploadedFile, validateUpload } from "@/lib/storage";

export async function GET(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { searchParams } = new URL(request.url);
  const folder = searchParams.get("folder") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const rows = await db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt));

  const filtered = rows
    .filter((r) => !folder || r.folder === folder)
    .filter(
      (r) =>
        !q ||
        r.filename.toLowerCase().includes(q) ||
        r.altId.toLowerCase().includes(q) ||
        r.altEn.toLowerCase().includes(q) ||
        r.folder.toLowerCase().includes(q),
    );

  return NextResponse.json({ assets: filtered });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.MEDIA_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Select a file to upload." }, { status: 400 });
  }

  const folder = String(formData.get("folder") || "general");
  const preferredCategory = String(formData.get("mediaType") || "");
  const validation = validateUpload(
    { name: file.name, type: file.type, size: file.size },
    preferredCategory || undefined,
  );
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await saveUploadedFile({
    buffer,
    originalName: file.name,
    mimeType: file.type,
    folder,
  });

  const [created] = await db
    .insert(mediaAssets)
    .values({
      filename: stored.filename,
      originalName: file.name,
      url: stored.url,
      mimeType: file.type,
      mediaType: validation.category,
      fileSizeBytes: stored.fileSizeBytes,
      folder,
      altId: String(formData.get("altId") || ""),
      altEn: String(formData.get("altEn") || ""),
      captionId: String(formData.get("captionId") || ""),
      captionEn: String(formData.get("captionEn") || ""),
      photographer: String(formData.get("photographer") || ""),
      rightsInfo: String(formData.get("rightsInfo") || ""),
      isDevPlaceholder: false,
      uploadedBy: auth.user.id,
    })
    .returning();

  await recordAuditLog({
    actor: auth.user,
    action: "media.upload",
    entityType: "media_asset",
    entityId: created.id,
    details: { filename: created.filename, mimeType: created.mimeType },
  });

  return NextResponse.json({ asset: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.MEDIA_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Media id is required." }, { status: 400 });
  }

  // Prevent deleting media currently referenced by services, projects, clients, or gallery
  const [svcRef, projRef, galRef, clientRef] = await Promise.all([
    db.select({ id: services.id }).from(services).where(eq(services.coverMediaId, id)).limit(1),
    db.select({ id: projects.id }).from(projects).where(eq(projects.coverMediaId, id)).limit(1),
    db.select({ id: galleryItems.id }).from(galleryItems).where(eq(galleryItems.mediaId, id)).limit(1),
    db.select({ id: clients.id }).from(clients).where(eq(clients.logoMediaId, id)).limit(1),
  ]);

  if (svcRef[0] || projRef[0] || galRef[0] || clientRef[0]) {
    return NextResponse.json(
      { error: "Asset is currently in use by published or draft content and cannot be deleted." },
      { status: 409 },
    );
  }

  await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  await recordAuditLog({
    actor: auth.user,
    action: "media.delete",
    entityType: "media_asset",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
