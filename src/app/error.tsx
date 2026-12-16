"use client";
import Link from "next/link";
import { site } from "@/lib/site";
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <section className="error-page">
      <div className="container">
        <h1>Something didn’t load.</h1>
        <p>
          Please try again. If you were completing a form, contact me directly
          by email so we can continue the conversation.
        </p>
        <div className="error-actions">
          <button className="button button-primary" onClick={retry}>
            Try again
          </button>
          <Link href="/contact" className="button button-secondary">
            Contact {site.name.split(" ")[0]}
          </Link>
        </div>
      </div>
    </section>
  );
}
