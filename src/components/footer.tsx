import Link from "next/link";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { navigation, site, whatsappHref } from "@/lib/site";
import { Brand } from "./ui";
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand inverse />
            <p>
              AI powered marketing for small and medium businesses.
              <br />
              Clear plans. Practical next steps.
            </p>
            <span className="location">
              <MapPin size={16} />
              {site.location}
            </span>
          </div>
          <div>
            <h2>Explore</h2>
            <nav aria-label="Footer navigation">
              {navigation.map((item) => (
                <Link href={item.href} key={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div>
            <h2>Let’s connect</h2>
            <a href={`mailto:${site.email}`}>
              <Mail size={17} />
              {site.email}
            </a>
            <a href={whatsappHref}>
              <MessageCircle size={17} />
              WhatsApp: {site.whatsapp}
            </a>
            {site.socialLinks
              .filter((link) => /^https:\/\//.test(link.url))
              .map((link) => (
                <a href={link.url} key={link.label}>
                  {link.label}
                </a>
              ))}
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {site.brand}. All rights reserved.
          </span>
          <Link href="/privacy">Privacy information</Link>
          <span>Made for meaningful growth.</span>
        </div>
      </div>
    </footer>
  );
}
