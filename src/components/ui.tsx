import Link from "next/link";
import Image from "next/image";
import {
  ChartNoAxesCombined,
  Compass,
  Mail,
  Sparkles,
  Target,
  Check,
  type LucideIcon,
} from "lucide-react";
import { consultationHref, services, site } from "@/lib/site";
export function LogoArtwork({
  monogram = false,
  className = "",
  eager = false,
}: {
  monogram?: boolean;
  className?: string;
  eager?: boolean;
}) {
  return (
    <span
      className={`logo-artwork ${monogram ? "logo-monogram" : ""} ${className}`}
    >
      <Image
        src="/brand/dinesh-d-digital-logo-teal.svg"
        alt={site.brand}
        width={1774}
        height={887}
        sizes={monogram ? "180px" : "(max-width: 640px) 280px, 400px"}
        loading={eager ? "eager" : "lazy"}
      />
    </span>
  );
}
export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className={`brand ${inverse ? "brand-inverse" : ""}`}
      aria-label={`${site.brand} home`}
    >
      <LogoArtwork eager={!inverse} />
    </Link>
  );
}
export function ConsultationButton({
  light = false,
  className = "",
}: {
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={consultationHref}
      className={`button ${light ? "button-light" : "button-primary"} ${className}`}
    >
      {site.consultationText}
    </Link>
  );
}
export function Eyebrow({
  children,
  light = false,
}: {
  children: React.ReactNode;
  light?: boolean;
}) {
  return (
    <p className={`eyebrow ${light ? "eyebrow-light" : ""}`}>
      <span aria-hidden="true" />
      {children}
    </p>
  );
}
export const serviceIcons: Record<string, LucideIcon> = {
  strategy: Compass,
  ads: Target,
  email: Mail,
};
export function ServiceCards() {
  return (
    <div className="service-grid">
      {services.map((service) => {
        const Icon = serviceIcons[service.icon];
        return (
          <Link
            key={service.id}
            className="service-card"
            href={`/services#${service.id}`}
          >
            <span className="icon-tile">
              <Icon size={25} strokeWidth={1.6} />
            </span>
            <h3>{service.title}</h3>
            <p>{service.description}</p>
            <span className="text-link">
              Explore {service.short.toLowerCase()}
              <span className="link-mark" aria-hidden="true">
                +
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
export function Callout() {
  return (
    <section className="final-cta">
      <div className="container final-inner">
        <div>
          <Eyebrow>Start with a clear next step</Eyebrow>
          <h2>
            Get your free customised
            <br className="desktop-break" /> digital marketing plan.
          </h2>
          <p>
            Book a free consultation to review your challenges and decide what
            to focus on next.
          </p>
        </div>
        <ConsultationButton />
      </div>
    </section>
  );
}
export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="page-intro">
      <div className="container">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1>{title}</h1>
        <div className="intro-copy">{children}</div>
      </div>
    </section>
  );
}
export function CheckItem({ children }: { children: React.ReactNode }) {
  return (
    <li>
      <Check size={18} aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}
export function GrowthVisual() {
  return (
    <div
      className="growth-visual"
      aria-label="A marketing plan connects your business to the right audience, meaningful enquiries, and ongoing improvement"
      role="img"
    >
      <div className="visual-grid" />
      <div className="visual-orbit orbit-one" />
      <div className="visual-orbit orbit-two" />
      <div className="visual-caption">
        <Sparkles size={16} /> CLEAR STRATEGY. PRACTICAL AI.
      </div>
      <div className="business-node">
        <span className="node-icon">
          <ChartNoAxesCombined size={33} strokeWidth={1.7} />
        </span>
        <span>
          Your business<strong>A plan for your goals.</strong>
        </span>
      </div>
      <svg
        className="connections"
        viewBox="0 0 500 450"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M250 167V222M250 222H105V285M250 222H395V285M250 222V365"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <circle cx="250" cy="222" r="5" fill="currentColor" />
      </svg>
      <div className="outcome audience">
        <span className="small-icon">
          <Target size={20} />
        </span>
        <strong>The right audience</strong>
        <span>Reach suitable customers.</span>
      </div>
      <div className="outcome enquiries">
        <span className="small-icon">
          <Mail size={20} />
        </span>
        <strong>Meaningful enquiries</strong>
        <span>Make the next step simple.</span>
      </div>
      <div className="improvement">
        <span className="improvement-symbol">
          <Sparkles size={17} />
        </span>
        Clear actions. Keep improving.
      </div>
      <span className="visual-corner corner-top" />
      <span className="visual-corner corner-bottom" />
    </div>
  );
}
