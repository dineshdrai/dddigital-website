import Link from "next/link";
import { site } from "@/lib/site";
import { Eyebrow } from "@/components/ui";
export default function NotFound() {
  return (
    <section className="error-page">
      <div className="container">
        <Eyebrow>Page not found</Eyebrow>
        <h1>Let’s find your way.</h1>
        <p>
          This page may have moved, or the article hasn’t been published yet.
          Explore the services or start a conversation about your business.
        </p>
        <div className="error-actions">
          <Link className="button button-primary" href="/">
            Back to Home
          </Link>
          <Link className="button button-secondary" href="/contact">
            Contact {site.name.split(" ")[0]}
          </Link>
        </div>
      </div>
    </section>
  );
}
