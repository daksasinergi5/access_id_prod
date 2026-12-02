import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roles, users } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import {
  hashPassword,
  recordAuditLog,
  requireApiPermission,
} from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { userInviteSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.USERS_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      roleId: roles.id,
      roleSlug: roles.slug,
      roleName: roles.name,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .orderBy(desc(users.createdAt));

  return NextResponse.json({ users: rows });
}

export async function POST(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.USERS_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const body = await request.json();
  const parsed = userInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide valid name, email, role, and initial password (8+ chars)." },
      { status: 400 },
    );
  }

  const [roleRow] = await db
    .select()
    .from(roles)
    .where(eq(roles.slug, parsed.data.roleSlug))
    .limit(1);
  if (!roleRow) {
    return NextResponse.json({ error: "Role not found." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [created] = await db
    .insert(users)
    .values({
      email,
      name: parsed.data.name,
      passwordHash,
      roleId: roleRow.id,
      isActive: true,
      invitedBy: auth.user.id,
    })
    .returning();

  await recordAuditLog({
    actor: auth.user,
    action: "user.invite",
    entityType: "user",
    entityId: created.id,
    details: { email: created.email, role: roleRow.slug },
  });

  return NextResponse.json(
    {
      user: {
        id: created.id,
        email: created.email,
        name: created.name,
        roleSlug: roleRow.slug,
      },
    },
    { status: 201 },
  );
}

export async function PATCH(request: Request) {
  const auth = await requireApiPermission(PERMISSIONS.USERS_MANAGE);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: "User id is required." }, { status: 400 });
  }
  if (body.id === auth.user.id && body.isActive === false) {
    return NextResponse.json(
      { error: "You cannot deactivate your own Super Admin account." },
      { status: 400 },
    );
  }

  const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (typeof body.isActive === "boolean") updates.isActive = body.isActive;
  if (body.roleSlug) {
    const [roleRow] = await db
      .select()
      .from(roles)
      .where(eq(roles.slug, body.roleSlug))
      .limit(1);
    if (roleRow) updates.roleId = roleRow.id;
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, body.id))
    .returning();

  await recordAuditLog({
    actor: auth.user,
    action: "user.update",
    entityType: "user",
    entityId: body.id,
    details: { isActive: body.isActive, roleSlug: body.roleSlug },
  });

  return NextResponse.json({ user: { id: updated.id, isActive: updated.isActive } });
}
