import { Mail, MapPin, MessageCircle } from "lucide-react";
import { EnquiryForm } from "@/components/enquiry-form";
import { ConsultationButton, Eyebrow, PageIntro } from "@/components/ui";
import { botProtectionConfigured, deliveryConfigured } from "@/lib/email";
import { site, whatsappHref } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Contact & Free Consultation",
  `Discuss your business with ${site.name}. Request a free consultation and a customised digital marketing plan, or get in touch by email or WhatsApp.`,
  "/contact",
);
export const dynamic = "force-dynamic";
export default async function Contact({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const { intent } = await searchParams;
  const consultation = intent === "consultation";
  return (
    <>
      <PageIntro
        eyebrow="Your free customised digital marketing plan"
        title="Let’s find your next step."
      >
        <p>
          Want more relevant enquiries, clearer ad results, or easier follow-up?
          Tell me what’s getting in the way. We’ll use the free consultation to
          build a practical plan for your business.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container contact-grid">
          <aside className="contact-aside">
            <Eyebrow>Clear advice. Practical actions.</Eyebrow>
            <h2>Know where to focus.</h2>
            <p>{site.consultationOffer}</p>
            <ConsultationButton />
            <div className="contact-flow-note">
              <strong>
                {site.bookingUrl
                  ? "Choose a time that suits you."
                  : "How your consultation request works"}
              </strong>
              <p>
                {site.bookingUrl
                  ? "Use the consultation button to open the booking page. If it won’t load, contact me directly using the details below."
                  : "Send your request and I’ll follow up by email to arrange a suitable time. Submitting a request does not book a call or reserve a time."}
              </p>
            </div>
            <div className="contact-detail">
              <Mail size={20} />
              <div>
                <strong>Email</strong>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </div>
            </div>
            <div className="contact-detail">
              <MessageCircle size={20} />
              <div>
                <strong>WhatsApp</strong>
                <a href={whatsappHref}>{site.whatsapp}</a>
              </div>
            </div>
            <div className="contact-detail">
              <MapPin size={20} />
              <div>
                <strong>Based in</strong>
                <span>{site.location}</span>
              </div>
            </div>
            {site.socialLinks
              .filter((l) => /^https:\/\//.test(l.url))
              .map((l) => (
                <div className="contact-detail" key={l.label}>
                  <a href={l.url}>{l.label}</a>
                </div>
              ))}
          </aside>
          <EnquiryForm
            key={consultation ? "consultation" : "enquiry"}
            available={deliveryConfigured()}
            consultation={consultation}
            turnstileSiteKey={
              botProtectionConfigured()
                ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
                : undefined
            }
          />
        </div>
      </section>
    </>
  );
}
