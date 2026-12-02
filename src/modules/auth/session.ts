import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  permissions,
  rolePermissions,
  roles,
  sessions,
  users,
} from "@/db/schema";
import { ensureSchema } from "@/db/bootstrap";
import { hasPermission, type PermissionKey, type RoleSlug } from "./permissions";

export const SESSION_COOKIE_NAME = "access_cms_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  roleId: string;
  roleSlug: RoleSlug;
  roleName: string;
  isActive: boolean;
  permissions: PermissionKey[];
};

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

function hashSessionToken(rawToken: string): string {
  const secret = process.env.AUTH_SECRET || "dev-local-access-indonesia-secret-key";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

export async function createSession(userId: string): Promise<string> {
  await ensureSchema();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const reqHeaders = await headers();
  const ipAddress =
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = reqHeaders.get("user-agent") || "";

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
    ipAddress,
    userAgent,
  });

  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function destroySession(): Promise<void> {
  await ensureSchema();
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    await ensureSchema();
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({
        userId: users.id,
        email: users.email,
        name: users.name,
        isActive: users.isActive,
        roleId: roles.id,
        roleSlug: roles.slug,
        roleName: roles.name,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);

    const record = rows[0];
    if (!record || !record.isActive) return null;

    const permRows = await db
      .select({ key: permissions.key })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, record.roleId));

    return {
      id: record.userId,
      email: record.email,
      name: record.name,
      roleId: record.roleId,
      roleSlug: record.roleSlug as RoleSlug,
      roleName: record.roleName,
      isActive: record.isActive,
      permissions: permRows.map((p) => p.key as PermissionKey),
    };
  } catch {
    return null;
  }
}

export async function requireAuthPage(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/admin/login");
  }
  return user;
}

export async function requireApiPermission(
  permission: PermissionKey,
): Promise<{ user: AuthUser } | { error: string; status: number }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Authentication required.", status: 401 };
  }
  if (!hasPermission(user.permissions, permission)) {
    return {
      error: `Insufficient permission: requires ${permission}.`,
      status: 403,
    };
  }
  return { user };
}

export async function recordAuditLog(params: {
  actor?: AuthUser | null;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await ensureSchema();
  let ip = params.ipAddress || "";
  if (!ip) {
    try {
      const h = await headers();
      ip =
        h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        h.get("x-real-ip") ||
        "";
    } catch {
      ip = "";
    }
  }
  await db.insert(auditLogs).values({
    actorId: params.actor?.id ?? null,
    actorEmail: params.actor?.email ?? "system",
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ?? "",
    details: params.details ?? {},
    ipAddress: ip,
  });
}
