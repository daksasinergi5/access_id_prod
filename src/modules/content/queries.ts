import { asc, desc, eq, and, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { runSeed } from "@/db/seed";
import {
  clients,
  documents,
  galleryAlbums,
  galleryItems,
  mediaAssets,
  navigationItems,
  offices,
  pages,
  pageSections,
  projectCategories,
  projects,
  projectServices,
  seoMetadata,
  services,
  siteSettings,
  testimonials,
} from "@/db/schema";
import type { Locale } from "@/lib/i18n";

let initPromise: Promise<void> | null = null;

export async function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await ensureSchema();
      const existingPages = await db.select({ id: pages.id }).from(pages).limit(1);
      if (existingPages.length === 0) {
        await runSeed();
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function getPublishedPageSections(pageSlug: string) {
  await ensureInitialized();
  const [page] = await db.select().from(pages).where(eq(pages.slug, pageSlug)).limit(1);
  if (!page) return [];

  const rows = await db
    .select()
    .from(pageSections)
    .where(and(eq(pageSections.pageId, page.id), eq(pageSections.isVisible, true)))
    .orderBy(asc(pageSections.sortOrder));

  return rows
    .filter((row) => row.publishedData !== null)
    .map((row) => ({
      id: row.id,
      sectionKey: row.sectionKey,
      sectionType: row.sectionType,
      layoutVariant: row.layoutVariant,
      sortOrder: row.sortOrder,
      data: row.publishedData as Record<string, unknown>,
    }));
}

export async function getPublishedServices(locale: Locale) {
  await ensureInitialized();
  const rows = await db
    .select({
      id: services.id,
      slug: services.slug,
      sortOrder: services.sortOrder,
      publishedContent: services.publishedContent,
      coverUrl: mediaAssets.url,
      coverAltId: mediaAssets.altId,
      coverAltEn: mediaAssets.altEn,
      coverWidth: mediaAssets.width,
      coverHeight: mediaAssets.height,
      coverIsDev: mediaAssets.isDevPlaceholder,
    })
    .from(services)
    .leftJoin(mediaAssets, eq(services.coverMediaId, mediaAssets.id))
    .where(eq(services.status, "published"))
    .orderBy(asc(services.sortOrder));

  return rows
    .filter((r) => r.publishedContent !== null)
    .map((r) => {
      const bundle = r.publishedContent!;
      const localized = locale === "en" ? bundle.en : bundle.id;
      return {
        id: r.id,
        slug: r.slug,
        sortOrder: r.sortOrder,
        ...localized,
        cover: {
          url: r.coverUrl || "/media/dev/service-production.jpg",
          alt: (locale === "en" ? r.coverAltEn : r.coverAltId) || localized.title,
          width: r.coverWidth || 1440,
          height: r.coverHeight || 1080,
          isDevPlaceholder: Boolean(r.coverIsDev),
        },
      };
    });
}

export async function getPublishedServiceBySlug(slug: string, locale: Locale) {
  const all = await getPublishedServices(locale);
  const service = all.find((s) => s.slug === slug);
  if (!service) return null;

  const relatedLinks = await db
    .select({ projectId: projectServices.projectId })
    .from(projectServices)
    .where(eq(projectServices.serviceId, service.id));

  const projectIds = relatedLinks.map((l) => l.projectId);
  const relatedProjects =
    projectIds.length > 0
      ? await getPublishedProjects(locale, { projectIds })
      : [];

  return { service, relatedProjects };
}

export async function getProjectCategories() {
  await ensureInitialized();
  return db
    .select()
    .from(projectCategories)
    .orderBy(asc(projectCategories.sortOrder));
}

export async function getPublishedProjects(
  locale: Locale,
  options?: {
    categorySlug?: string;
    featuredOnly?: boolean;
    projectIds?: string[];
  },
) {
  await ensureInitialized();
  const rows = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      year: projects.year,
      location: projects.location,
      clientDisplayName: projects.clientDisplayName,
      isFeatured: projects.isFeatured,
      isVerified: projects.isVerified,
      verificationNote: projects.verificationNote,
      sortOrder: projects.sortOrder,
      publishedContent: projects.publishedContent,
      categorySlug: projectCategories.slug,
      categoryNameId: projectCategories.nameId,
      categoryNameEn: projectCategories.nameEn,
      coverUrl: mediaAssets.url,
      coverAltId: mediaAssets.altId,
      coverAltEn: mediaAssets.altEn,
      coverWidth: mediaAssets.width,
      coverHeight: mediaAssets.height,
      coverIsDev: mediaAssets.isDevPlaceholder,
    })
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .leftJoin(mediaAssets, eq(projects.coverMediaId, mediaAssets.id))
    .where(eq(projects.status, "published"))
    .orderBy(asc(projects.sortOrder), desc(projects.year));

  return rows
    .filter((r) => r.publishedContent !== null)
    .filter((r) => (!options?.categorySlug || r.categorySlug === options.categorySlug))
    .filter((r) => (!options?.featuredOnly || r.isFeatured))
    .filter((r) => (!options?.projectIds || options.projectIds.includes(r.id)))
    .map((r) => {
      const bundle = r.publishedContent!;
      const localized = locale === "en" ? bundle.en : bundle.id;
      return {
        id: r.id,
        slug: r.slug,
        year: r.year,
        location: r.location,
        clientDisplayName: r.clientDisplayName,
        isFeatured: r.isFeatured,
        isVerified: r.isVerified,
        verificationNote: r.verificationNote,
        category: {
          slug: r.categorySlug || "general",
          name: (locale === "en" ? r.categoryNameEn : r.categoryNameId) || "Project",
        },
        cover: {
          url: r.coverUrl || "/media/dev/hero-stage.jpg",
          alt: (locale === "en" ? r.coverAltEn : r.coverAltId) || localized.title,
          width: r.coverWidth || 1440,
          height: r.coverHeight || 1080,
          isDevPlaceholder: Boolean(r.coverIsDev),
        },
        documentationMediaIds: bundle.documentationMediaIds || [],
        ...localized,
      };
    });
}

export async function getPublishedProjectBySlug(slug: string, locale: Locale) {
  const all = await getPublishedProjects(locale);
  const idx = all.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;

  const project = all[idx];
  const nextProject = all.length > 1 ? all[(idx + 1) % all.length] : null;

  const docMedia =
    project.documentationMediaIds.length > 0
      ? await db
          .select()
          .from(mediaAssets)
          .where(inArray(mediaAssets.id, project.documentationMediaIds))
      : [];

  return {
    project,
    nextProject,
    documentation: docMedia.map((m) => ({
      id: m.id,
      url: m.url,
      alt: (locale === "en" ? m.altEn : m.altId) || project.title,
      caption: locale === "en" ? m.captionEn : m.captionId,
      width: m.width || 1440,
      height: m.height || 1080,
      isDevPlaceholder: m.isDevPlaceholder,
    })),
  };
}

export async function getPublishedClientsAndTestimonials(locale: Locale) {
  await ensureInitialized();
  const clientRows = await db
    .select({
      id: clients.id,
      slug: clients.slug,
      name: clients.name,
      industryId: clients.industryId,
      industryEn: clients.industryEn,
      websiteUrl: clients.websiteUrl,
      isFeatured: clients.isFeatured,
      isVerified: clients.isVerified,
      verificationNote: clients.verificationNote,
      logoUrl: mediaAssets.url,
    })
    .from(clients)
    .leftJoin(mediaAssets, eq(clients.logoMediaId, mediaAssets.id))
    .where(eq(clients.status, "published"))
    .orderBy(asc(clients.sortOrder));

  // Only show testimonials that are explicitly approved, verified, AND published
  const testimonialRows = await db
    .select()
    .from(testimonials)
    .where(
      and(
        eq(testimonials.status, "published"),
        eq(testimonials.isApproved, true),
        eq(testimonials.isVerified, true),
      ),
    )
    .orderBy(asc(testimonials.sortOrder));

  return {
    clients: clientRows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      industry: locale === "en" ? c.industryEn : c.industryId,
      websiteUrl: c.websiteUrl,
      isFeatured: c.isFeatured,
      isVerified: c.isVerified,
      verificationNote: c.verificationNote,
      logoUrl: c.logoUrl,
    })),
    testimonials: testimonialRows.map((t) => ({
      id: t.id,
      authorName: t.authorName,
      authorRole: locale === "en" ? t.authorRoleEn : t.authorRoleId,
      quote: locale === "en" ? t.quoteEn : t.quoteId,
    })),
  };
}

export async function getPublishedGallery(locale: Locale, albumSlug?: string) {
  await ensureInitialized();
  const albums = await db
    .select()
    .from(galleryAlbums)
    .where(eq(galleryAlbums.status, "published"))
    .orderBy(asc(galleryAlbums.sortOrder));

  const rows = await db
    .select({
      id: galleryItems.id,
      titleId: galleryItems.titleId,
      titleEn: galleryItems.titleEn,
      captionId: galleryItems.captionId,
      captionEn: galleryItems.captionEn,
      location: galleryItems.location,
      year: galleryItems.year,
      albumSlug: galleryAlbums.slug,
      albumNameId: galleryAlbums.nameId,
      albumNameEn: galleryAlbums.nameEn,
      url: mediaAssets.url,
      altId: mediaAssets.altId,
      altEn: mediaAssets.altEn,
      width: mediaAssets.width,
      height: mediaAssets.height,
      isDevPlaceholder: mediaAssets.isDevPlaceholder,
    })
    .from(galleryItems)
    .innerJoin(galleryAlbums, eq(galleryItems.albumId, galleryAlbums.id))
    .innerJoin(mediaAssets, eq(galleryItems.mediaId, mediaAssets.id))
    .where(eq(galleryItems.status, "published"))
    .orderBy(asc(galleryItems.sortOrder));

  const filtered = albumSlug ? rows.filter((r) => r.albumSlug === albumSlug) : rows;

  return {
    albums: albums.map((a) => ({
      id: a.id,
      slug: a.slug,
      name: locale === "en" ? a.nameEn : a.nameId,
    })),
    items: filtered.map((r) => ({
      id: r.id,
      title: locale === "en" ? r.titleEn : r.titleId,
      caption: locale === "en" ? r.captionEn : r.captionId,
      location: r.location,
      year: r.year,
      albumSlug: r.albumSlug,
      albumName: locale === "en" ? r.albumNameEn : r.albumNameId,
      url: r.url,
      alt: (locale === "en" ? r.altEn : r.altId) || (locale === "en" ? r.titleEn : r.titleId),
      width: r.width || 1440,
      height: r.height || 1080,
      isDevPlaceholder: r.isDevPlaceholder,
    })),
  };
}

export async function getActiveCompanyProfile() {
  await ensureInitialized();
  const [active] = await db
    .select()
    .from(documents)
    .where(eq(documents.isActive, true))
    .orderBy(desc(documents.publishedAt))
    .limit(1);

  const history = await db
    .select()
    .from(documents)
    .orderBy(desc(documents.publishedAt));

  return { active: active ?? history[0] ?? null, history };
}

export async function getOffices(locale: Locale) {
  await ensureInitialized();
  const rows = await db.select().from(offices).orderBy(asc(offices.sortOrder));
  return rows.map((o) => ({
    id: o.id,
    city: o.city,
    label: locale === "en" ? o.labelEn : o.labelId,
    address: o.address,
    phone: o.phone,
    email: o.email,
    whatsapp: o.whatsapp,
    mapsUrl: o.mapsUrl,
    isPrimary: o.isPrimary,
    isVerified: o.isVerified,
  }));
}

export async function getHeaderNavigation(locale: Locale) {
  await ensureInitialized();
  const rows = await db
    .select()
    .from(navigationItems)
    .where(and(eq(navigationItems.location, "header"), eq(navigationItems.isVisible, true)))
    .orderBy(asc(navigationItems.sortOrder));

  return rows.map((n) => ({
    id: n.id,
    label: locale === "en" ? n.labelEn : n.labelId,
    href: n.href,
  }));
}

export async function getSiteSettingsMap() {
  await ensureInitialized();
  const rows = await db.select().from(siteSettings);
  const map: Record<string, Record<string, unknown>> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

export async function getSeoForRoute(routeKey: string, locale: Locale) {
  await ensureInitialized();
  const [row] = await db
    .select()
    .from(seoMetadata)
    .where(eq(seoMetadata.routeKey, routeKey))
    .limit(1);

  if (!row) return null;
  return {
    title: locale === "en" ? row.titleEn : row.titleId,
    description: locale === "en" ? row.descriptionEn : row.descriptionId,
    ogImageUrl: row.ogImageUrl,
    canonicalUrl: row.canonicalUrl,
    noIndex: row.noIndex,
  };
}
