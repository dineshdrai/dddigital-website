import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { getPublishedPosts } from "@/lib/posts";
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!site.url) return [];
  return ["", "/about", "/services", "/blog", "/contact", "/privacy"]
    .map((path) => ({ url: `${site.url}${path}` }))
    .concat(
      (await getPublishedPosts()).map((post) => ({
        url: `${site.url}/blog/${post.slug}`,
        lastModified: post.date,
      })),
    );
}
