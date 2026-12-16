import Link from "next/link";
import {
  BrainCircuit,
  ChartNoAxesCombined,
  CircleHelp,
  Clock3,
  Focus,
  MessageSquareText,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  Callout,
  CheckItem,
  ConsultationButton,
  Eyebrow,
  GrowthVisual,
  LogoArtwork,
  ServiceCards,
} from "@/components/ui";
import { site } from "@/lib/site";
import { pageMetadata } from "@/lib/metadata";
import { PlayfulGrowth } from "@/components/playful-growth";
export const metadata = pageMetadata(
  "AI Powered Digital Marketing for Your Business",
  `Not getting enough enquiries? Explore AI powered strategy, Meta Ads, and email marketing with ${site.name}. Start with a free customised marketing plan.`,
  "/",
);
const challenges = [
  {
    icon: MessageSquareText,
    text: "Posting regularly, but getting few enquiries?",
  },
  {
    icon: ChartNoAxesCombined,
    text: "Spending on ads without knowing what’s working?",
  },
  { icon: Focus, text: "Reaching people who aren’t likely to buy?" },
  { icon: SlidersHorizontal, text: "Seeing enquiries and sales come and go?" },
  { icon: Clock3, text: "Losing hours to content and manual follow-ups?" },
  { icon: BrainCircuit, text: "Unsure which AI tools could actually help?" },
];
const faqs = [
  [
    "Is this right for my business?",
    "I help small and medium businesses that need a clearer marketing plan, more relevant enquiries, or better follow-up. The free consultation helps us find a suitable starting point.",
  ],
  [
    "What happens during the free consultation?",
    "We’ll review your business, goals, and marketing challenges. I’ll create a free customised digital marketing plan with practical steps you can start using immediately.",
  ],
  [
    "Do I need any marketing or AI experience?",
    "No. I’ll explain the options in simple language and help you understand what to do next.",
  ],
  [
    "How can AI support my marketing?",
    "AI can help research ideas, draft content, reduce repetitive tasks, and review results. I choose tools for a clear purpose and review their output with your business in mind.",
  ],
  [
    "How do we start working together?",
    "Request a free consultation first. If you’d like help putting the plan into action, we’ll discuss the work and costs based on your needs.",
  ],
];
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <Eyebrow>
              AI powered marketing for small & medium businesses
            </Eyebrow>
            <h1>
              Get a clear plan
              <br />
              to reach the
              <br />
              <span>right customers.</span>
            </h1>
            <p>
              Putting time and money into marketing without enough enquiries? I
              help you use AI, targeted ads, and email follow-ups to reach
              suitable customers and support sales.
            </p>
            <p className="hero-offer">
              Start with a free customised digital marketing plan.
            </p>
            <div className="hero-actions">
              <ConsultationButton />
              <Link href="/services" className="button button-secondary">
                Explore My Services
              </Link>
            </div>
            <div className="hero-signoff">
              <LogoArtwork monogram className="hero-logo-mark" />
              <span>
                <strong>{site.name}</strong>
                <span>
                  {site.title} · {site.location}
                </span>
              </span>
            </div>
          </div>
          <PlayfulGrowth>
            <GrowthVisual />
          </PlayfulGrowth>
        </div>
        <div className="container hero-bottom">
          <span>Your business goals. A clear plan. Practical next steps.</span>
          <div>
            <span>STRATEGY</span>
            <span>META ADS</span>
            <span>AUTOMATION</span>
          </div>
        </div>
      </section>
      <section className="section challenges-section">
        <div className="container split-heading">
          <div>
            <Eyebrow>Does this sound familiar?</Eyebrow>
            <h2>
              Busy with marketing.
              <br />
              Still short of enquiries?
            </h2>
            <p className="section-copy">
              When every channel feels like a guessing game, it’s hard to know
              where to spend your time and budget.
            </p>
          </div>
          <div className="challenge-list">
            {challenges.map(({ icon: Icon, text }) => (
              <div key={text}>
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="container">
          <p className="bridge-note">
            <Sparkles size={20} aria-hidden="true" />A clear strategy connects
            your message, ads, and follow-ups to your business goals.
          </p>
        </div>
      </section>
      <section className="section services-overview">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <Eyebrow>How I can help</Eyebrow>
              <h2>Plan. Reach. Follow up.</h2>
            </div>
            <p>
              Know what to focus on, reach suitable customers, and follow up
              with people who show interest.
            </p>
          </div>
          <ServiceCards />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="approach-panel">
            <div className="approach-intro">
              <Eyebrow light>How we move forward</Eyebrow>
              <h2>
                From a marketing problem
                <br />
                to practical next steps.
              </h2>
              <p>
                Start with a free consultation and plan. If we work together, I
                help put it into action and review what’s working.
              </p>
              <Link href="/about" className="text-link light-link">
                Get to know my approach
                <span className="link-mark" aria-hidden="true">
                  +
                </span>
              </Link>
            </div>
            <div className="process-list">
              {[
                {
                  icon: Search,
                  title: "Understand",
                  text: "We discuss your business, customers, goals, and what’s getting in the way.",
                },
                {
                  icon: Focus,
                  title: "Plan",
                  text: "You get a customised plan showing what to focus on and where to start.",
                },
                {
                  icon: BrainCircuit,
                  title: "Put it to work",
                  text: "We use suitable campaigns and AI tools to plan content and reduce repetitive tasks.",
                },
                {
                  icon: ChartNoAxesCombined,
                  title: "Learn & improve",
                  text: "We track useful results, see what’s working, and make improvements.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <div className="process-item" key={title}>
                  <span className="process-icon">
                    <Icon size={22} strokeWidth={1.6} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="section about-preview">
        <div className="container about-grid">
          <div className="personal-card">
            <LogoArtwork className="personal-logo" />
            <p>
              Clear advice.
              <br />
              <span>Practical AI.</span>
            </p>
            <div>
              <strong>{site.name}</strong>
              <span>{site.title}</span>
            </div>
            <span className="personal-card-corner">
              <Sparkles size={25} />
            </span>
          </div>
          <div>
            <Eyebrow>Personal support for your business</Eyebrow>
            <h2>
              Hi, I’m {site.name.split(" ")[0]}.<br />
              Let’s make your
              <br />
              marketing easier.
            </h2>
            <p>
              I’m an {site.title} based in {site.location}. I help small and
              medium business owners get clearer about their marketing.
            </p>
            <p>
              I combine strategy, Meta Ads, and email automation with useful AI
              tools, clear advice, and human review.
            </p>
            <Link href="/about" className="text-link">
              More about me
              <span className="link-mark" aria-hidden="true">
                +
              </span>
            </Link>
          </div>
        </div>
      </section>
      <section className="section consultation-section">
        <div className="container consultation-grid">
          <div>
            <Eyebrow>Your free customised marketing plan</Eyebrow>
            <h2>
              Know what to do next.
              <br />
              And where to start.
            </h2>
            <p>{site.consultationOffer}</p>
            <ConsultationButton />
            <p className="small-note">
              Clear advice for your business. No marketing or AI experience
              needed.
            </p>
          </div>
          <div className="consultation-includes">
            <span className="icon-tile">
              <MessageSquareText size={25} strokeWidth={1.6} />
            </span>
            <h3>What we’ll cover</h3>
            <ul className="check-list">
              <CheckItem>Your business and what you want to achieve</CheckItem>
              <CheckItem>What’s holding your marketing back</CheckItem>
              <CheckItem>
                Opportunities to reach and follow up with customers
              </CheckItem>
              <CheckItem>
                A customised plan with clear actions to start
              </CheckItem>
            </ul>
          </div>
        </div>
      </section>
      <section className="section faq-section">
        <div className="container faq-grid">
          <div>
            <Eyebrow>Before we talk</Eyebrow>
            <h2>A few helpful answers.</h2>
            <p>Still have something on your mind?</p>
            <Link href="/contact" className="text-link">
              Let’s talk
              <span className="link-mark" aria-hidden="true">
                +
              </span>
            </Link>
            <CircleHelp
              className="faq-decoration"
              size={84}
              strokeWidth={0.8}
              aria-hidden="true"
            />
          </div>
          <div className="faq-list">
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <Callout />
    </>
  );
}
