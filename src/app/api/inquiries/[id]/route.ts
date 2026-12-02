import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, inquiryActivities, users } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { inquiryUpdateSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiPermission(PERMISSIONS.INQUIRIES_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { id } = await context.params;
  const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
  if (!inquiry) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  const activities = await db
    .select({
      id: inquiryActivities.id,
      actionType: inquiryActivities.actionType,
      note: inquiryActivities.note,
      fromStatus: inquiryActivities.fromStatus,
      toStatus: inquiryActivities.toStatus,
      createdAt: inquiryActivities.createdAt,
      actorName: users.name,
    })
    .from(inquiryActivities)
    .leftJoin(users, eq(inquiryActivities.actorId, users.id))
    .where(eq(inquiryActivities.inquiryId, id))
    .orderBy(desc(inquiryActivities.createdAt));

  return NextResponse.json({ inquiry, activities });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiPermission(PERMISSIONS.INQUIRIES_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await ensureInitialized();
  const { id } = await context.params;
  const [existing] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = inquiryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { status, assignedTo, note } = parsed.data;
  const updates: Partial<typeof inquiries.$inferInsert> = { updatedAt: new Date() };

  if (status && status !== existing.status) {
    updates.status = status;
  }
  if (assignedTo !== undefined && assignedTo !== existing.assignedTo) {
    updates.assignedTo = assignedTo;
  }

  const [updated] = await db
    .update(inquiries)
    .set(updates)
    .where(eq(inquiries.id, id))
    .returning();

  if (status && status !== existing.status) {
    await db.insert(inquiryActivities).values({
      inquiryId: id,
      actorId: auth.user.id,
      actionType: "status_changed",
      fromStatus: existing.status,
      toStatus: status,
      note: note || `Status updated from ${existing.status} to ${status}.`,
    });
  } else if (assignedTo !== undefined && assignedTo !== existing.assignedTo) {
    await db.insert(inquiryActivities).values({
      inquiryId: id,
      actorId: auth.user.id,
      actionType: "assigned",
      note: note || "Updated account manager assignment.",
    });
  } else if (note && note.trim().length > 0) {
    await db.insert(inquiryActivities).values({
      inquiryId: id,
      actorId: auth.user.id,
      actionType: "note_added",
      note: note.trim(),
    });
  }

  await recordAuditLog({
    actor: auth.user,
    action: "inquiry.update",
    entityType: "inquiry",
    entityId: id,
    details: { referenceCode: existing.referenceCode, status, assignedTo },
  });

  return NextResponse.json({ inquiry: updated });
}
