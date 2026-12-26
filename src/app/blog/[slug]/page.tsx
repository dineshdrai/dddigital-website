import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Callout, Eyebrow } from "@/components/ui";
import { ArticleCard, ArticleImage } from "@/components/article-card";
import { articleHeadings, remarkArticleHeadings } from "@/lib/article-markdown";
import {
  draftPreviewsEnabled,
  formatDate,
  getPost,
  getPublishedPosts,
  isPublic,
} from "@/lib/posts";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const articleOrigin = site.url || "https://agency.dineshddigital.com";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug, draftPreviewsEnabled());
  if (!post)
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  const author = post.author ?? site.name;
  return {
    ...pageMetadata(post.title, post.excerpt, `/blog/${slug}`),
    ...(post.seoTitle ? { title: { absolute: post.seoTitle } } : {}),
    authors: [{ name: author }],
    robots: isPublic(post) ? undefined : { index: false, follow: false },
    openGraph: {
      type: "article",
      title: post.seoTitle ?? post.title,
      description: post.excerpt,
      publishedTime: post.date,
      authors: [author],
      images: [{ url: new URL(post.image, articleOrigin), alt: post.imageAlt }],
      ...(site.url ? { url: `${site.url}/blog/${slug}` } : {}),
    },
  };
}

export default async function Article({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug, draftPreviewsEnabled());
  if (!post) notFound();
  const published = isPublic(post);
  const author = post.author ?? site.name;
  const url = `${articleOrigin}/blog/${slug}`;
  const related = (await getPublishedPosts())
    .filter((entry) => entry.slug !== slug)
    .sort(
      (a, b) =>
        Number(b.category === post.category) -
        Number(a.category === post.category),
    )
    .slice(0, 3);
  const headings = articleHeadings(post.content);
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    image: new URL(post.image, articleOrigin).href,
    author: { "@type": "Person", name: author },
    mainEntityOfPage: url,
  };
  const encodedUrl = encodeURIComponent(url);
  const share = [
    [
      "LinkedIn",
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    ],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    [
      "WhatsApp",
      `https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}`,
    ],
    [
      "Email",
      `mailto:?subject=${encodeURIComponent(post.title)}&body=${encodedUrl}`,
    ],
  ];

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
            {!published && (
              <div className="draft-notice">
                <strong>Local draft preview.</strong> This article is hidden
                from public listings and the sitemap.
              </div>
            )}
            <span className="article-category">{post.category}</span>
            <h1>{post.title}</h1>
            <p>{post.excerpt}</p>
            <div className="article-meta">
              <span>
                By <Link href="/about">{author}</Link>
              </span>
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <span>{post.readingTime} min read</span>
            </div>
            <ArticleImage post={post} cover />
          </div>
        </header>
        <div className="container article-body">
          {headings.length > 0 && (
            <nav className="article-toc" aria-label="Table of contents">
              <h2>In this article</h2>
              <ol>
                {headings.map((heading) => (
                  <li
                    key={heading.id}
                    className={
                      heading.depth === 3 ? "article-toc-subheading" : undefined
                    }
                  >
                    <a href={`#${heading.id}`}>{heading.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <ReactMarkdown remarkPlugins={[remarkGfm, remarkArticleHeadings]}>
            {post.content}
          </ReactMarkdown>
          <aside className="article-author" aria-label="About the author">
            <h2>{author}</h2>
            <p>
              {site.title} at {site.brand}. I help small and medium businesses
              use digital marketing and AI to reach customers and follow up with
              enquiries.
            </p>
            <Link href="/about">About the author</Link>
          </aside>
          {published && (
            <nav className="article-share" aria-label="Share this article">
              <h2>Share this article</h2>
              {share.map(([label, href]) => (
                <a key={label} href={href}>
                  {label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </article>
      {published && (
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
            <h2>Related articles</h2>
            <div className="blog-grid">
              {related.map((entry) => (
                <ArticleCard post={entry} key={entry.slug} related />
              ))}
            </div>
          </div>
        </section>
      )}
      <Callout />
    </>
  );
}
