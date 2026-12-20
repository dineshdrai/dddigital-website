import { PageIntro } from "@/components/ui";
import { site } from "@/lib/site";
import { readEmailConfiguration } from "@/lib/email-config";
export const dynamic = "force-dynamic";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Privacy Information",
  `How ${site.brand} uses the information you share through business enquiries and consultation requests.`,
  "/privacy",
);
export default function Privacy() {
  const configuration = readEmailConfiguration();
  const provider =
    configuration.configured && configuration.provider === "resend"
      ? "Resend"
      : "FormSubmit";
  return (
    <>
      <PageIntro
        eyebrow="Your details, handled with care"
        title="Privacy information"
      >
        <p>
          A plain language explanation of the information used when you contact{" "}
          {site.brand}.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container privacy-body">
          <h2>Information you choose to share</h2>
          <p>
            The enquiry form asks for your name, email address, service of
            interest, and a message about your business. You can also choose to
            provide a business name, website or social link, and phone or
            WhatsApp number.
          </p>
          <p>
            Please avoid sharing passwords, payment details, private customer
            records, or other sensitive information in the form.
          </p>
          <h2>How your information is used</h2>
          <p>
            Your details are used to respond to your enquiry, understand your
            business needs, and arrange a consultation if you request one.
            Submitting the form does not sign you up for a marketing mailing
            list.
          </p>
          <h2>Email delivery and website security</h2>
          <p>
            The form sends your enquiry through {provider} to {site.email}. An
            accepted request means the email provider has accepted it for
            processing; it does not guarantee inbox delivery. Email services and
            the hosting provider process information needed to provide their
            services.
          </p>
          <p>
            The website uses a hidden spam field, basic timing checks, and
            temporary rate limits. A hash of the request’s IP address is held
            temporarily in server memory for rate limiting. The application does
            not save enquiries in a website database.
          </p>
          <p>
            If Cloudflare Turnstile is enabled, its spam protection check
            processes browser and network signals. The check only appears when
            it is configured. You can contact me directly if it is unavailable.
          </p>
          <h2>Cookies, fonts, and analytics</h2>
          <p>
            When analytics is enabled and you allow it, Google Analytics
            measures page visits and navigation. Google may use cookies and
            process browser and device information. Your choice is saved in your
            browser and can be changed under Analytics preferences on this page.
            Fonts are served locally. Hosting and spam protection services may
            process technical data.
          </p>
          <h2>External services</h2>
          <p>
            Email, WhatsApp, social profile links, and any configured booking
            page take you to external services. Their privacy practices apply
            when you use them. No booking details are collected by a calendar on
            this website.
          </p>
          <h2>Questions and requests</h2>
          <p>
            Enquiries may remain in the business email account as part of our
            correspondence. For questions about your information, or to request
            access, correction, or deletion, email{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a>. Please identify
            the enquiry you are asking about without sending unnecessary
            personal information.
          </p>
        </div>
      </section>
    </>
  );
}
