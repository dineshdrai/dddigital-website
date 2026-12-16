"use client";
import { useState } from "react";
import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { categories } from "@/lib/site";
import type { PostSummary } from "@/lib/posts";
export function BlogList({ posts }: { posts: PostSummary[] }) {
  const [category, setCategory] = useState("All topics");
  const [query, setQuery] = useState("");
  const filtered = posts.filter(
    (post) =>
      (category === "All topics" || post.category === category) &&
      `${post.title} ${post.excerpt}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <div className="blog-tools">
        <div
          className="category-list"
          role="group"
          aria-label="Filter articles by category"
        >
          {["All topics", ...categories].map((item) => (
            <button
              key={item}
              className="filter-chip"
              aria-pressed={item === category}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="search-field">
          <label htmlFor="article-search" className="sr-only">
            Search published articles
          </label>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            id="article-search"
            placeholder="Search articles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <span className="sr-only">{filtered.length} articles found.</span>
        {filtered.length ? (
          <div className="blog-grid">
            {filtered.map((post) => (
              <ArticleCard key={post.slug} post={post} />
            ))}
          </div>
        ) : (
          <div className="empty-blog">
            <BookOpen size={36} strokeWidth={1.3} aria-hidden="true" />
            <h2>
              {posts.length
                ? "No articles match just yet."
                : "Practical insights are on the way."}
            </h2>
            <p>
              {posts.length
                ? "Try a different topic or a shorter search to find something useful."
                : "Simple guides to AI, ads, and email follow-up will appear here once published. Need a plan for your own business? Start with a free consultation."}
            </p>
            {category !== "All topics" || query ? (
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setCategory("All topics");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/services" className="text-link">
                Explore how I can help
                <span className="link-mark" aria-hidden="true">
                  +
                </span>
              </Link>
            )}
          </div>
        )}
      </div>
    </>
  );
}
export function ArticleCard({ post }: { post: PostSummary }) {
  return (
    <Link className="article-card" href={`/blog/${post.slug}`}>
      <span className="article-category">{post.category}</span>
      <h2>{post.title}</h2>
      <p>{post.excerpt}</p>
      <div className="article-meta">
        <time dateTime={post.date}>
          {new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(post.date))}
        </time>
        <span>{post.readingTime} min read</span>
      </div>
    </Link>
  );
}
