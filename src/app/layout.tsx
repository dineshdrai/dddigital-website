import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Analytics } from "@/components/analytics";
import { MotionEffects } from "@/components/motion-effects";
import { services, site } from "@/lib/site";
export const metadata: Metadata = {
  metadataBase: new URL(site.url || "http://localhost:3000"),
  title: {
    default: `${site.brand} | AI Powered Digital Marketing`,
    template: `%s | ${site.brand}`,
  },
  description: `Get a clear marketing plan for your business with ${site.name}. AI powered strategy, Meta Ads, and email follow-up. Start with a free consultation.`,
  openGraph: {
    siteName: site.brand,
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${site.brand} — Clear plans. Practical next steps.`,
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  robots: site.url
    ? { index: true, follow: true }
    : { index: false, follow: true },
};
export const viewport: Viewport = { themeColor: "#fafbf8" };
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: site.brand,
    description:
      "AI powered digital marketing for small and medium businesses.",
    founder: { "@type": "Person", name: site.name, jobTitle: site.title },
    email: site.email,
    ...(site.url ? { url: site.url } : {}),
    sameAs: site.socialLinks
      .filter((l) => /^https:\/\//.test(l.url))
      .map((l) => l.url),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Digital marketing services",
      itemListElement: services.map((service) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: service.title },
      })),
    },
  };
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Header />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <MotionEffects />
        {process.env.NODE_ENV === "production" &&
          process.env.GA4_CONTAINER_READY === "true" && <Analytics />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
