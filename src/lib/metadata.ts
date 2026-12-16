import type { Metadata } from "next";
import { site } from "./site";
export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: site.url ? { canonical: `${site.url}${path}` } : undefined,
    openGraph: {
      title: `${title} | ${site.brand}`,
      description,
      type: "website",
      ...(site.url ? { url: `${site.url}${path}` } : {}),
    },
  };
}
