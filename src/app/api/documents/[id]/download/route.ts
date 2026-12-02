import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await ensureInitialized();
  const { id } = await context.params;

  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const relativePath = doc.fileUrl.replace(/^\/+/, "");
  const fullPath = path.resolve(process.cwd(), "public", relativePath);
  const publicRoot = path.resolve(process.cwd(), "public");
  if (!fullPath.startsWith(publicRoot)) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  try {
    const fileBuffer = await fs.readFile(fullPath);
    await db
      .update(documents)
      .set({ downloadCount: sql`${documents.downloadCount} + 1` })
      .where(eq(documents.id, doc.id));

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "application/pdf",
        "Content-Disposition": `attachment; filename="${doc.fileName}"`,
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "PDF file missing on storage." }, { status: 404 });
  }
}
