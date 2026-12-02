import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { galleryAlbums, galleryItems, mediaAssets } from "@/db/schema";
import { ensureInitialized } from "@/modules/content/queries";
import { requireAuthPage } from "@/modules/auth/session";
import { hasPermission, PERMISSIONS } from "@/modules/auth/permissions";
import { GalleryManager } from "@/components/admin/GalleryManager";

export default async function AdminGalleryPage() {
  const user = await requireAuthPage();
  await ensureInitialized();

  if (!hasPermission(user.permissions, PERMISSIONS.MEDIA_MANAGE)) {
    return (
      <div className="p-6 bg-surface border border-border rounded-[var(--radius-admin)] text-sm text-muted">
        Permission denied.
      </div>
    );
  }

  const [albums, items, mediaRows] = await Promise.all([
    db.select().from(galleryAlbums).orderBy(asc(galleryAlbums.sortOrder)),
    db
      .select({
        id: galleryItems.id,
        albumId: galleryItems.albumId,
        titleId: galleryItems.titleId,
        location: galleryItems.location,
        year: galleryItems.year,
        url: mediaAssets.url,
      })
      .from(galleryItems)
      .innerJoin(mediaAssets, eq(galleryItems.mediaId, mediaAssets.id))
      .orderBy(asc(galleryItems.sortOrder)),
    db
      .select({ id: mediaAssets.id, filename: mediaAssets.filename, url: mediaAssets.url })
      .from(mediaAssets)
      .where(eq(mediaAssets.mediaType, "image"))
      .orderBy(desc(mediaAssets.createdAt)),
  ]);

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-border space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Assets / Gallery
        </p>
        <h1 className="font-display text-3xl font-bold text-ink">Gallery Management</h1>
        <p className="text-sm text-muted">
          Manage normalized gallery categories and link verified photography from the Media Library.
        </p>
      </header>

      <GalleryManager
        initialAlbums={albums}
        initialItems={items}
        mediaOptions={mediaRows}
      />
    </div>
  );
}
