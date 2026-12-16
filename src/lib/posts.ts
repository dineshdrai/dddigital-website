import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { categories } from "./site";
const directory = path.join(process.cwd(), "content/blog");
const metadataSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.enum(categories),
  excerpt: z.string().min(1),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(
      (d) =>
        !Number.isNaN(Date.parse(d)) &&
        new Date(d).toISOString().slice(0, 10) === d,
      "Use a real ISO date",
    ),
  published: z.boolean(),
});
export type Post = z.infer<typeof metadataSchema> & {
  content: string;
  readingTime: number;
};
export type PostSummary = Omit<Post, "content">;
export function getAllPosts(): Post[] {
  const posts = fs
    .readdirSync(directory)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { data, content } = matter(
        fs.readFileSync(path.join(directory, file), "utf8"),
      );
      const metadata = metadataSchema.parse(data);
      if (`${metadata.slug}.md` !== file)
        throw new Error(`Article filename must match its slug: ${file}`);
      return {
        ...metadata,
        content,
        readingTime: Math.max(
          1,
          Math.ceil(content.trim().split(/\s+/).length / 200),
        ),
      };
    });
  if (new Set(posts.map((p) => p.slug)).size !== posts.length)
    throw new Error("Duplicate blog slug");
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}
export function getPublishedPosts() {
  return getAllPosts().filter(
    (post) =>
      post.published && post.date <= new Date().toISOString().slice(0, 10),
  );
}
export function getPost(slug: string, allowDrafts = false) {
  return (allowDrafts ? getAllPosts() : getPublishedPosts()).find(
    (post) => post.slug === slug,
  );
}
export function draftPreviewsEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.BLOG_DRAFT_PREVIEWS === "true"
  );
}
export function getPostSummaries(): PostSummary[] {
  return getPublishedPosts().map((post) => ({
    title: post.title,
    slug: post.slug,
    category: post.category,
    excerpt: post.excerpt,
    date: post.date,
    published: post.published,
    readingTime: post.readingTime,
  }));
}
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
