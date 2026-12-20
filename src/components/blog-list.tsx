"use client";
import { useState } from "react";
import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import { categories } from "@/lib/site";
import type { PostSummary } from "@/lib/posts";

const allTopics = "All Topics";
type SearchablePost = PostSummary & { searchText: string };

export function BlogList({ posts }: { posts: SearchablePost[] }) {
  const [category, setCategory] = useState<string>(allTopics);
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = posts.filter(
    (post) =>
      (category === allTopics || post.category === category) &&
      terms.every((term) => post.searchText.includes(term)),
  );

  return (
    <>
      <div className="blog-tools">
        <div
          className="category-list"
          role="group"
          aria-label="Filter articles by category"
        >
          {[allTopics, ...categories].map((item) => (
            <button
              key={item}
              type="button"
              className="filter-chip"
              aria-pressed={item === category}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="blog-search-controls">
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
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="filter-chip clear-blog-filters"
            onClick={() => {
              setCategory(allTopics);
              setQuery("");
            }}
          >
            Clear Filters
          </button>
        </div>
      </div>
      <p className="sr-only" role="status">
        {filtered.length} {filtered.length === 1 ? "article" : "articles"}{" "}
        found.
      </p>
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
              ? "No articles match your filters."
              : "Practical insights are on the way."}
          </h2>
          <p>
            {posts.length
              ? "Try a different topic, shorten your search, or clear your filters."
              : "Guides to AI, ads, and email follow-up will appear here once published."}
          </p>
          {!posts.length && (
            <Link href="/services" className="text-link">
              Explore how I can help
            </Link>
          )}
        </div>
      )}
    </>
  );
}
