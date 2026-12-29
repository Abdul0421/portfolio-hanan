import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getPublishedActivities, getPublishedProjects } from "@/lib/store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, activities] = await Promise.all([getPublishedProjects(), getPublishedActivities()]);
  const base = siteUrl.origin;

  return [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${base}/gallery`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/activities`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    ...projects.map((p) => ({
      url: `${base}/work/${p.slug}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...activities.map((a) => ({
      url: `${base}/activities/${a.slug}`,
      lastModified: new Date(a.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];
}
