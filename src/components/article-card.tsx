import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PostSummary } from "@/lib/posts";

export function ArticleImage({
  post,
  cover = false,
}: {
  post: Pick<PostSummary, "image" | "imageAlt">;
  cover?: boolean;
}) {
  return (
    <div className={cover ? "article-cover" : "article-card-media"}>
      <Image
        src={post.image}
        alt={post.imageAlt}
        fill
        unoptimized={post.image.startsWith("https://")}
        sizes={
          cover
            ? "(max-width: 900px) 92vw, 860px"
            : "(max-width: 600px) 92vw, (max-width: 1000px) 48vw, 400px"
        }
      />
    </div>
  );
}

export function ArticleCard({
  post,
  related = false,
}: {
  post: PostSummary;
  related?: boolean;
}) {
  const Heading = related ? "h3" : "h2";
  return (
    <article className="article-card">
      <ArticleImage post={post} />
      <div className="article-card-copy">
        <span className="article-category">{post.category}</span>
        <Heading>{post.title}</Heading>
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
        <Link
          className="text-link article-more"
          href={`/blog/${post.slug}`}
          aria-label={`Read More: ${post.title}`}
        >
          Read More <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
