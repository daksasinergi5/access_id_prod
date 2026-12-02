import type { MetadataRoute } from "next";
import { getPublishedProjects, getPublishedServices } from "@/modules/content/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticPaths = [
    "",
    "/about",
    "/services",
    "/works",
    "/clients",
    "/gallery",
    "/company-profile",
    "/contact",
    "/privacy-policy",
  ];

  const [servicesList, projectsList] = await Promise.all([
    getPublishedServices("id"),
    getPublishedProjects("id"),
  ]);

  const entries: MetadataRoute.Sitemap = [];

  for (const p of staticPaths) {
    for (const locale of ["id", "en"] as const) {
      entries.push({
        url: `${baseUrl}/${locale}${p}`,
        lastModified: new Date(),
        alternates: {
          languages: {
            id: `${baseUrl}/id${p}`,
            en: `${baseUrl}/en${p}`,
          },
        },
      });
    }
  }

  for (const svc of servicesList) {
    for (const locale of ["id", "en"] as const) {
      entries.push({
        url: `${baseUrl}/${locale}/services/${svc.slug}`,
        lastModified: new Date(),
      });
    }
  }

  for (const proj of projectsList) {
    for (const locale of ["id", "en"] as const) {
      entries.push({
        url: `${baseUrl}/${locale}/works/${proj.slug}`,
        lastModified: new Date(),
      });
    }
  }

  return entries;
}
