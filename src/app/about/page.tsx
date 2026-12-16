import { BrainCircuit, Handshake, Lightbulb, RefreshCw } from "lucide-react";
import {
  Callout,
  ConsultationButton,
  Eyebrow,
  PageIntro,
} from "@/components/ui";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
export const metadata = pageMetadata(
  `About ${site.name}`,
  `Meet ${site.name}, ${site.title} helping small and medium business owners turn digital marketing into a clear, practical plan.`,
  "/about",
);
export default function About() {
  return (
    <>
      <PageIntro
        eyebrow="The person behind the plan"
        title="Clear advice for your next step."
      >
        <p>
          I’m {site.name}, an {site.title} based in {site.location}. I help
          small and medium business owners reach suitable customers and make
          marketing easier to manage.
        </p>
      </PageIntro>
      <section className="section">
        <div className="container about-story">
          <div className="about-statement">
            <Eyebrow>Hi, I’m {site.name.split(" ")[0]}</Eyebrow>
            <h2>
              Your business first.
              <br />
              <span>AI with a clear purpose.</span>
            </h2>
            <div className="signature">{site.name}</div>
            <p>
              {site.title} · {site.brand}
            </p>
          </div>
          <div className="prose-copy">
            <h2>You’re running a business. Marketing should help.</h2>
            <p>
              Few enquiries, unclear ad results, and missed follow-ups make it
              hard to know what to try next. I help you connect those pieces
              with a plan built around your customers and goals.
            </p>
            <p>
              My services bring together digital marketing strategy, Facebook
              and Instagram ads, and email follow-up. We choose the right
              starting point for your business.
            </p>
            <h3>Useful AI tools. Human judgment.</h3>
            <p>
              I use suitable AI tools to research ideas, draft content, and
              simplify repetitive work. I review the output for accuracy and
              relevance to your business.
            </p>
            <p>
              Start with a free consultation. You’ll get a customised digital
              marketing plan with practical next steps.
            </p>
            <ConsultationButton />
          </div>
        </div>
      </section>
      <section className="section values-section">
        <div className="container">
          <Eyebrow>What you can expect</Eyebrow>
          <h2>Simple advice you can act on.</h2>
          <div className="values-grid">
            {[
              {
                icon: Handshake,
                title: "Transparency",
                text: "Understand what I recommend, why it matters, and what the work involves.",
              },
              {
                icon: Lightbulb,
                title: "Practical advice",
                text: "Focus on useful actions that fit your goals, time, and budget.",
              },
              {
                icon: RefreshCw,
                title: "Continuous improvement",
                text: "Review results, learn what helps, and adjust the plan as needed.",
              },
              {
                icon: BrainCircuit,
                title: "Thoughtful use of AI",
                text: "Choose tools for a clear task and review the work before it reaches your customers.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon size={26} strokeWidth={1.5} />
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <Callout />
    </>
  );
}
