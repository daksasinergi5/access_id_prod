import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { saveUploadedFile, validateUpload } from "@/lib/storage";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const rows = await db.select().from(documents).orderBy(desc(documents.publishedAt));
  return NextResponse.json({ documents: rows });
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
    return NextResponse.json({ error: "Select a PDF document to upload." }, { status: 400 });
  }

  const validation = validateUpload(
    { name: file.name, type: file.type, size: file.size },
    "document",
  );
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let pageCount = 1;
  try {
    const parsedPdf = await PDFDocument.load(buffer);
    pageCount = parsedPdf.getPageCount();
  } catch {
    return NextResponse.json({ error: "Uploaded file is not a valid PDF document." }, { status: 400 });
  }

  const stored = await saveUploadedFile({
    buffer,
    originalName: file.name,
    mimeType: "application/pdf",
    folder: "documents",
  });

  const version = String(formData.get("version") || "1.1").trim();
  const language = String(formData.get("language") || "bilingual");
  const titleId = String(formData.get("titleId") || `Company Profile v${version}`);
  const titleEn = String(formData.get("titleEn") || `Company Profile v${version}`);
  const setActive = String(formData.get("isActive") || "true") === "true";

  if (setActive) {
    await db.update(documents).set({ isActive: false });
  }

  const slug = `company-profile-v${version.replace(/[^a-z0-9]+/gi, "-")}-${Date.now().toString().slice(-4)}`.toLowerCase();

  const [created] = await db
    .insert(documents)
    .values({
      slug,
      titleId,
      titleEn,
      descriptionId: String(formData.get("descriptionId") || ""),
      descriptionEn: String(formData.get("descriptionEn") || ""),
      version,
      language,
      fileUrl: stored.url,
      fileName: stored.filename,
      fileSizeBytes: stored.fileSizeBytes,
      mimeType: "application/pdf",
      pageCount,
      isActive: setActive,
      uploadedBy: auth.user.id,
      publishedAt: new Date(),
    })
    .returning();

  await recordAuditLog({
    actor: auth.user,
    action: "document.upload",
    entityType: "document",
    entityId: created.id,
    details: { version, fileName: created.fileName, isActive: setActive },
  });

  revalidatePath("/id/company-profile");
  revalidatePath("/en/company-profile");
  return NextResponse.json({ document: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.MEDIA_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: "Document id required." }, { status: 400 });

  await db.update(documents).set({ isActive: false });
  const [updated] = await db
    .update(documents)
    .set({ isActive: true, updatedAt: new Date() })
    .where(eq(documents.id, id))
    .returning();

  await recordAuditLog({
    actor: auth.user,
    action: "document.set_active",
    entityType: "document",
    entityId: id,
  });

  revalidatePath("/id/company-profile");
  revalidatePath("/en/company-profile");
  return NextResponse.json({ document: updated });
}
