import { BlogList } from "@/components/blog-list";
import { Callout, PageIntro } from "@/components/ui";
import { getPublishedPosts } from "@/lib/posts";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Marketing Insights & Practical Guides",
  "Clear, practical ideas about AI marketing, digital strategy, Meta Ads, and email marketing for small and medium business owners.",
  "/blog",
);
export const dynamic = "force-dynamic";

export default async function Blog() {
  const posts = (await getPublishedPosts()).map(({ content, ...post }) => ({
    ...post,
    searchText: [post.title, post.excerpt, post.category, content]
      .join(" ")
      .toLowerCase(),
  }));
  return (
    <>
      <PageIntro
        eyebrow="Simple marketing guides"
        title="Understand your options. Take the next step."
      >
        <p>
          Practical ideas to reach suitable customers, follow up with enquiries,
          and use AI in everyday marketing.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container">
          <BlogList posts={posts} />
        </div>
      </section>
      <Callout />
    </>
  );
}
