import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Callout, Eyebrow } from "@/components/ui";
import { ArticleCard } from "@/components/blog-list";
import {
  draftPreviewsEnabled,
  formatDate,
  getPost,
  getPostSummaries,
} from "@/lib/posts";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug, draftPreviewsEnabled());
  if (!post)
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  return {
    ...pageMetadata(post.title, post.excerpt, `/blog/${slug}`),
    robots: !post.published ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date,
      authors: [site.name],
      ...(site.url ? { url: `${site.url}/blog/${post.slug}` } : {}),
    },
  };
}
export default async function Article({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug, draftPreviewsEnabled());
  if (!post) notFound();
  const related = getPostSummaries()
    .filter((p) => p.slug !== slug && p.category === post.category)
    .slice(0, 3);
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    author: { "@type": "Person", name: site.name },
    ...(site.url ? { mainEntityOfPage: `${site.url}/blog/${post.slug}` } : {}),
  };
  return (
    <>
      <article>
        <header className="article-header">
          <div className="container">
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/blog">Blog</Link>
              <span aria-hidden="true">/</span>
              <span>{post.category}</span>
            </nav>
            {!post.published && (
              <div className="draft-notice">
                <strong>Local draft preview.</strong> This article is not
                published and is hidden from listings and the sitemap.
              </div>
            )}
            <span className="article-category">{post.category}</span>
            <h1>{post.title}</h1>
            <p>{post.excerpt}</p>
            <div className="article-meta">
              <span>By {site.name}</span>
              <time dateTime={post.date}>
                {!post.published ? "Draft date: " : ""}
                {formatDate(post.date)}
              </time>
              <span>{post.readingTime} min read</span>
            </div>
          </div>
        </header>
        <div className="container article-body">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {post.content}
          </ReactMarkdown>
        </div>
      </article>
      {post.published && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {related.length > 0 && (
        <section className="section related-section">
          <div className="container">
            <Eyebrow>Keep exploring</Eyebrow>
            <h2>More useful perspectives.</h2>
            <div className="blog-grid">
              {related.map((p) => (
                <ArticleCard post={p} key={p.slug} />
              ))}
            </div>
          </div>
        </section>
      )}
      <Callout />
    </>
  );
}
