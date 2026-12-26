import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient, type InStatement } from "@libsql/client";
import { cache } from "react";
import { z } from "zod";
import { categories } from "./site";

export const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const dateSchema = z.iso.date();
const imageSchema = z.string().refine((value) => {
  if (/^\/blog\/[a-z0-9][a-z0-9-]*\.(webp|png|jpe?g|avif)$/i.test(value))
    return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Use an image in public/blog or a public HTTPS image URL");

export const postSchema = z.object({
  title: z.string().trim().min(1),
  slug: slugSchema,
  category: z.enum(categories),
  author: z.string().trim().min(1).nullish(),
  seoTitle: z.string().trim().min(1).nullish(),
  excerpt: z.string().trim().min(1),
  date: dateSchema,
  published: z.boolean(),
  image: imageSchema,
  imageAlt: z.string().trim().min(1),
  content: z.string().trim().min(1),
});
export type PostInput = z.infer<typeof postSchema>;
export type Post = PostInput & { readingTime: number };
export type PostSummary = Omit<Post, "content">;

export const blogDatabasePath = path.join(process.cwd(), ".blog.sqlite");
export function openBlogDatabase(write = false) {
  const url = process.env.BLOG_DATABASE_URL?.trim();
  const authToken = write
    ? process.env.BLOG_DATABASE_WRITE_TOKEN
    : process.env.BLOG_DATABASE_READ_TOKEN;
  if (url && !authToken) throw new Error("Missing blog database token.");
  return createClient({
    url: url || pathToFileURL(blogDatabasePath).href,
    authToken,
  });
}

export const createPostsTable = `CREATE TABLE IF NOT EXISTS posts (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  date TEXT NOT NULL,
  published INTEGER NOT NULL CHECK (published IN (0, 1)),
  image TEXT NOT NULL,
  imageAlt TEXT NOT NULL,
  content TEXT NOT NULL,
  author TEXT,
  seoTitle TEXT
)`;

export function postWriteStatement(
  post: PostInput,
  overwrite: boolean,
): InStatement {
  return {
    sql: `INSERT INTO posts (slug, title, category, excerpt, date, published, image, imageAlt, content, author, seoTitle)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(slug) ${
            overwrite
              ? `DO UPDATE SET title = excluded.title,
            category = excluded.category, excerpt = excluded.excerpt, date = excluded.date,
            published = excluded.published, image = excluded.image, imageAlt = excluded.imageAlt,
            content = excluded.content, author = excluded.author, seoTitle = excluded.seoTitle`
              : "DO NOTHING"
          }`,
    args: [
      post.slug,
      post.title,
      post.category,
      post.excerpt,
      post.date,
      Number(post.published),
      post.image,
      post.imageAlt,
      post.content,
      post.author ?? null,
      post.seoTitle ?? null,
    ],
  };
}

async function readPosts(statement: InStatement): Promise<Post[]> {
  const db = openBlogDatabase();
  try {
    const { rows } = await db.execute(statement);
    return rows.map((row) => {
      const post = postSchema.parse({ ...row, published: row.published === 1 });
      return {
        ...post,
        readingTime: Math.ceil(post.content.split(/\s+/).length / 200),
      };
    });
  } finally {
    db.close();
  }
}

const today = () => new Date().toISOString().slice(0, 10);

export const getPublishedPosts = cache(() =>
  readPosts({
    sql: "SELECT * FROM posts WHERE published = 1 AND date <= ? ORDER BY date DESC, title, slug",
    args: [today()],
  }),
);

export const getPost = cache(async (slug: string, allowDrafts = false) => {
  if (!slugSchema.safeParse(slug).success) return undefined;
  const result = await readPosts({
    sql: allowDrafts
      ? "SELECT * FROM posts WHERE slug = ?"
      : "SELECT * FROM posts WHERE slug = ? AND published = 1 AND date <= ?",
    args: allowDrafts ? [slug] : [slug, today()],
  });
  return result[0];
});

export function isPublic(post: Post) {
  return post.published && post.date <= today();
}

export function draftPreviewsEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.BLOG_DRAFT_PREVIEWS === "true"
  );
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}
