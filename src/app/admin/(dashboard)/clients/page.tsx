import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, mediaAssets, testimonials } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { ClientsManager } from "@/components/admin/ClientsManager";

export default async function AdminClientsPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.CONTENT_EDIT)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied.
      </div>
    );
  }

  const [clientRows, testimonialRows, mediaRows] = await Promise.all([
    db
      .select({
        id: clients.id,
        name: clients.name,
        industryId: clients.industryId,
        logoMediaId: clients.logoMediaId,
        logoUrl: mediaAssets.url,
        status: clients.status,
        isVerified: clients.isVerified,
        verificationNote: clients.verificationNote,
      })
      .from(clients)
      .leftJoin(mediaAssets, eq(clients.logoMediaId, mediaAssets.id))
      .orderBy(asc(clients.sortOrder)),
    db.select().from(testimonials).orderBy(asc(testimonials.sortOrder)),
    db
      .select({
        id: mediaAssets.id,
        filename: mediaAssets.filename,
        url: mediaAssets.url,
        mediaType: mediaAssets.mediaType,
      })
      .from(mediaAssets)
      .orderBy(desc(mediaAssets.createdAt)),
  ]);

  const logoOptions = mediaRows.filter(
    (m) => m.mediaType === "logo" || m.mediaType === "image",
  );

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Content / Clients & Testimonials
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">
          Clients & Testimonials
        </h1>
        <p className="text-sm text-muted">
          Manage client logos (upload PNG, WebP, or sanitized SVG directly or select from Media
          Library) and govern testimonial approvals before publishing.
        </p>
      </header>

      <ClientsManager
        initialClients={clientRows}
        initialTestimonials={testimonialRows}
        mediaOptions={logoOptions}
        canCreate={hasPermission(user.permissions, PERMISSIONS.CONTENT_CREATE)}
        canPublish={hasPermission(user.permissions, PERMISSIONS.CONTENT_PUBLISH)}
        canUploadMedia={hasPermission(user.permissions, PERMISSIONS.MEDIA_MANAGE)}
      />
    </div>
  );
}
