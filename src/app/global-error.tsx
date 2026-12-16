"use client";
import { site } from "@/lib/site";
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "sans-serif",
          padding: "10vh 24px",
          maxWidth: 700,
          margin: "auto",
          lineHeight: 1.7,
        }}
      >
        <h1>Something didn’t load.</h1>
        <p>
          Please try again, or email{" "}
          <a href={`mailto:${site.email}`}>{site.email}</a> to get in touch.
        </p>
        <button onClick={retry} style={{ padding: "12px 20px" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
