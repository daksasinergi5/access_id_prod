import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  navigationItems,
  offices,
  redirects,
  seoMetadata,
  siteSettings,
} from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { recordAuditLog, requireApiPermission } from "@/modules/auth/session";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { redirectCreateSchema, seoUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiPermission(PERMISSIONS.DASHBOARD_VIEW);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();
  const [settings, officeRows, navRows, seoRows, redirectRows] = await Promise.all([
    db.select().from(siteSettings),
    db.select().from(offices).orderBy(asc(offices.sortOrder)),
    db.select().from(navigationItems).orderBy(asc(navigationItems.sortOrder)),
    db.select().from(seoMetadata).orderBy(asc(seoMetadata.routeKey)),
    db.select().from(redirects),
  ]);

  return NextResponse.json({
    settings,
    offices: officeRows,
    navigation: navRows,
    seo: seoRows,
    redirects: redirectRows,
  });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const scope = body.scope as "brand" | "office" | "navigation" | "seo" | "redirect";

  const requiredPerm =
    scope === "seo" || scope === "redirect"
      ? PERMISSIONS.SEO_MANAGE
      : PERMISSIONS.SETTINGS_MANAGE;

  const auth = await requireApiPermission(requiredPerm);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  await ensureInitialized();

  if (scope === "brand") {
    await db
      .insert(siteSettings)
      .values({ key: "brand", value: body.value, updatedBy: auth.user.id, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: body.value, updatedBy: auth.user.id, updatedAt: new Date() },
      });
    await recordAuditLog({
      actor: auth.user,
      action: "settings.update_brand",
      entityType: "site_settings",
      entityId: "brand",
    });
  } else if (scope === "office" && body.id) {
    await db
      .update(offices)
      .set({
        address: body.address,
        phone: body.phone,
        email: body.email,
        whatsapp: body.whatsapp,
        isVerified: Boolean(body.isVerified),
        updatedAt: new Date(),
      })
      .where(eq(offices.id, body.id));
    await recordAuditLog({
      actor: auth.user,
      action: "settings.update_office",
      entityType: "office",
      entityId: body.id,
    });
  } else if (scope === "navigation" && body.id) {
    await db
      .update(navigationItems)
      .set({
        labelId: body.labelId,
        labelEn: body.labelEn,
        isVisible: Boolean(body.isVisible),
        sortOrder: Number(body.sortOrder) || 0,
        updatedAt: new Date(),
      })
      .where(eq(navigationItems.id, body.id));
  } else if (scope === "seo") {
    const parsed = seoUpdateSchema.safeParse(body.seo);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid SEO metadata." }, { status: 400 });
    }
    await db
      .insert(seoMetadata)
      .values({ ...parsed.data, updatedBy: auth.user.id, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: seoMetadata.routeKey,
        set: { ...parsed.data, updatedBy: auth.user.id, updatedAt: new Date() },
      });
    await recordAuditLog({
      actor: auth.user,
      action: "seo.update",
      entityType: "seo_metadata",
      entityId: parsed.data.routeKey,
    });
  } else if (scope === "redirect") {
    const parsed = redirectCreateSchema.safeParse(body.redirect);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid redirect rule." }, { status: 400 });
    }
    await db
      .insert(redirects)
      .values({ ...parsed.data, isActive: true, createdBy: auth.user.id })
      .onConflictDoUpdate({
        target: redirects.fromPath,
        set: { toPath: parsed.data.toPath, statusCode: parsed.data.statusCode, isActive: true },
      });
  }

  revalidatePath("/id", "layout");
  revalidatePath("/en", "layout");
  return NextResponse.json({ ok: true });
}
