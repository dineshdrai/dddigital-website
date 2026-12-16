import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { getPublishedPosts } from "@/lib/posts";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!site.url) return [];
  return ["", "/about", "/services", "/blog", "/contact", "/privacy"]
    .map((path) => ({ url: `${site.url}${path}` }))
    .concat(
      getPublishedPosts().map((post) => ({
        url: `${site.url}/blog/${post.slug}`,
        lastModified: post.date,
      })),
    );
}
