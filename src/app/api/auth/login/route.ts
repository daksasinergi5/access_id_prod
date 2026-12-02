import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roles, users } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import {
  createSession,
  recordAuditLog,
  verifyPassword,
} from "@/modules/auth/session";
import { loginSchema } from "@/lib/validation";
import { checkRateLimit, hashIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    await ensureInitialized();

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit({
      key: `login:${hashIp(ip)}`,
      limit: 12,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait before trying again." },
        { status: 429 },
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email and password." },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        passwordHash: users.passwordHash,
        isActive: users.isActive,
        roleSlug: roles.slug,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, email))
      .limit(1);

    const user = rows[0];
    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    await createSession(user.id);
    await recordAuditLog({
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      details: { email: user.email, role: user.roleSlug },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleSlug: user.roleSlug,
        roleName: user.roleName,
      },
    });
  } catch (err) {
    console.error("[auth/login]", err);
    return NextResponse.json(
      { error: "Unable to process login right now." },
      { status: 500 },
    );
  }
}
