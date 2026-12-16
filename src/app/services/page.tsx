import Link from "next/link";
import {
  CheckItem,
  ConsultationButton,
  Eyebrow,
  PageIntro,
  serviceIcons,
} from "@/components/ui";
import { services, site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "AI Powered Digital Marketing Services",
  "Explore digital marketing strategy, Facebook and Instagram advertising, and email marketing and automation tailored to your business needs.",
  "/services",
);
export default function Services() {
  return (
    <>
      <PageIntro
        eyebrow="AI powered digital marketing services"
        title="A clear plan. Better connected marketing."
      >
        <p>
          Struggling to get enquiries or keep up with follow-ups? I help you
          connect your strategy, ads, and email marketing, using AI where it
          makes the work simpler.
        </p>
      </PageIntro>
      <div className="container">
        <nav className="service-jump-links" aria-label="Jump to a service">
          {services.map((s) => (
            <Link key={s.id} href={`#${s.id}`}>
              {s.title}
              <span aria-hidden="true">+</span>
            </Link>
          ))}
        </nav>
      </div>
      {services.map((s) => {
        const Icon = serviceIcons[s.icon];
        return (
          <section className="section service-detail" id={s.id} key={s.id}>
            <div className="container service-detail-grid">
              <div>
                <span className="icon-tile">
                  <Icon size={28} strokeWidth={1.5} />
                </span>
                <Eyebrow>{s.short}</Eyebrow>
                <h2>{s.title}</h2>
                <p className="service-description">{s.description}</p>
                <h3>Who it’s for</h3>
                <p>{s.for}</p>
                <h3>What gets in the way</h3>
                <p>{s.problem}</p>
              </div>
              <div className="service-scope">
                <h3>What it can include</h3>
                <ul className="check-list">
                  {s.includes.map((item) => (
                    <CheckItem key={item}>{item}</CheckItem>
                  ))}
                </ul>
                <div className="service-benefit">
                  <span>HOW THIS HELPS</span>
                  <p>{s.benefit}</p>
                </div>
                <ConsultationButton />
              </div>
            </div>
          </section>
        );
      })}
      <section className="section service-next">
        <div className="container narrow center">
          <Eyebrow>Find your starting point</Eyebrow>
          <h2>Not sure which service you need?</h2>
          <p>{site.consultationOffer}</p>
          <p>
            The plan helps us choose what to focus on. Any further work and
            costs depend on your needs and will be discussed before we begin.
          </p>
          <ConsultationButton />
        </div>
      </section>
    </>
  );
}
