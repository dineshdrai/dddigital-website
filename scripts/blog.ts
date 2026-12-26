import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import matter from "gray-matter";
import {
  createPostsTable,
  openBlogDatabase,
  postSchema,
  postWriteStatement,
  slugSchema,
} from "../src/lib/posts";

const [command, argument] = process.argv.slice(2);
nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

function readMarkdown(file: string) {
  const { data, content } = matter(readFileSync(file, "utf8"));
  const post = postSchema.parse({ ...data, content });
  if (
    post.image.startsWith("/") &&
    !existsSync(path.join("public", post.image))
  ) {
    throw new Error("The featured image file is missing.");
  }
  return post;
}

async function writePosts(
  db: ReturnType<typeof openBlogDatabase>,
  statements: ReturnType<typeof postWriteStatement>[],
) {
  const tx = await db.transaction("write");
  try {
    await tx.execute(createPostsTable);
    const { rows } = await tx.execute("PRAGMA table_info(posts)");
    if (!rows.some((column) => column.name === "author")) {
      await tx.execute("ALTER TABLE posts ADD COLUMN author TEXT");
    }
    if (!rows.some((column) => column.name === "seoTitle")) {
      await tx.execute("ALTER TABLE posts ADD COLUMN seoTitle TEXT");
    }
    await tx.batch(statements);
    await tx.commit();
  } finally {
    tx.close();
  }
}

async function manageBlog() {
  if (command === "bootstrap" && process.env.BLOG_DATABASE_URL?.trim()) return;
  if (
    ![
      "bootstrap",
      "seed",
      "save",
      "list",
      "export",
      "publish",
      "unpublish",
    ].includes(command)
  ) {
    throw new Error(
      "Use seed, save <file>, list, export <slug>, publish <slug>, or unpublish <slug>.",
    );
  }
  const db = openBlogDatabase(true);
  try {
    if (!process.env.BLOG_DATABASE_URL?.trim()) {
      await db.execute("PRAGMA busy_timeout = 5000");
    }
    if (command === "bootstrap" || command === "seed") {
      const posts = readdirSync("content/blog")
        .filter((file) => file.endsWith(".md"))
        .map((file) =>
          postWriteStatement(
            readMarkdown(path.join("content/blog", file)),
            false,
          ),
        );
      await writePosts(db, posts);
      console.log("Blog database is ready.");
    } else if (command === "list") {
      const { rows } = await db.execute(
        "SELECT slug, date, category, published FROM posts ORDER BY date DESC, slug",
      );
      console.table(
        rows.map(({ published, ...row }) => ({
          ...row,
          status: published ? "Published or scheduled" : "Draft",
        })),
      );
    } else if (command === "save") {
      if (!argument) throw new Error("Provide a Markdown file.");
      const post = readMarkdown(argument);
      await writePosts(db, [postWriteStatement(post, true)]);
      console.log(`Saved ${post.slug}.`);
    } else {
      const slug = slugSchema.parse(argument);
      if (command === "export") {
        const { rows } = await db.execute({
          sql: "SELECT * FROM posts WHERE slug = ?",
          args: [slug],
        });
        if (!rows[0]) throw new Error("Article not found.");
        const { content, published, author, ...metadata } = rows[0];
        process.stdout.write(
          matter.stringify(String(content) + "\n", {
            ...metadata,
            ...(author ? { author } : {}),
            published: published === 1,
          }),
        );
      } else {
        const { rowsAffected } = await db.execute({
          sql: "UPDATE posts SET published = ? WHERE slug = ?",
          args: [Number(command === "publish"), slug],
        });
        if (!rowsAffected) throw new Error("Article not found.");
        console.log(
          `${command === "publish" ? "Marked for publication" : "Unpublished"} ${slug}.`,
        );
      }
    }
  } finally {
    db.close();
  }
}

manageBlog().catch((error: unknown) => {
  // Database driver errors can contain connection details.
  console.error(
    error instanceof Error && !("code" in error)
      ? error.message
      : "Blog database operation failed. Check the database connection and permissions.",
  );
  process.exitCode = 1;
});
