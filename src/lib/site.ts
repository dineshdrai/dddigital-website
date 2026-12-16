function httpsUrl(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.toString().replace(/\/$/, "")
      : undefined;
  } catch {
    return undefined;
  }
}
export const site = {
  name: "Dinesh Dewan Rai",
  brand: "Dinesh D Digital",
  title: "AI Marketing Expert",
  email: "dddigital09@gmail.com",
  whatsapp: "9704831121",
  // Nakhipot is in Nepal. International format is needed for wa.me links.
  whatsappInternational: "9779704831121",
  location: "Nakhipot",
  url: (() => {
    const value = httpsUrl(process.env.NEXT_PUBLIC_SITE_URL);
    return value ? new URL(value).origin : undefined;
  })(),
  bookingUrl: httpsUrl(process.env.NEXT_PUBLIC_BOOKING_URL),
  socialLinks: [] as { label: string; url: string }[],
  consultationText: "Book a Free Consultation Call",
  consultationOffer:
    "During your free consultation, I’ll analyse your business and create a customised digital marketing plan that you can start implementing immediately.",
};
export const consultationHref =
  site.bookingUrl || "/contact?intent=consultation#enquiry";
export const whatsappHref = `https://wa.me/${site.whatsappInternational}`;
export const navigation = [
  { label: "Home", href: "/" },
  { label: "About Me", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];
export const services = [
  {
    id: "digital-marketing-strategy",
    short: "Strategy",
    title: "Digital Marketing Strategy",
    icon: "strategy",
    description:
      "Know who to reach, what to say, and where to focus your time and budget.",
    for: "Business owners doing a little of everything in marketing without a clear plan.",
    problem:
      "Posting, advertising, and trying new tools can feel busy without bringing enough enquiries. A clear strategy gives each activity a purpose.",
    includes: [
      "Review of your business and current marketing",
      "Research into your customers and their needs",
      "Clear goals and the right marketing channels",
      "Content and campaign plans",
      "A plan to attract enquiries and guide the next step",
      "AI tools for suitable, repeatable tasks",
      "Simple measures to review progress",
    ],
    benefit:
      "Clear priorities, better use of your resources, and a practical way to check what’s working.",
  },
  {
    id: "meta-ads",
    short: "Advertising",
    title: "Meta Ads",
    icon: "ads",
    description:
      "Reach suitable customers on Facebook and Instagram with a clear offer and a simple way to enquire.",
    for: "Businesses struggling to reach suitable customers or understand what their ads are achieving.",
    problem:
      "An unclear offer, broad targeting, or weak follow-up can make ad spend hard to justify. I help connect the ad to the enquiry process.",
    includes: [
      "Campaign strategy and setup",
      "Research into the people you want to reach",
      "Ad copy and image or video planning",
      "Campaigns designed to generate enquiries",
      "Follow-up ads for interested people, where appropriate",
      "Testing and improvements",
      "Clear reports on campaign performance",
    ],
    benefit:
      "A clearer message, more relevant reach, and better information to guide your advertising budget.",
  },
  {
    id: "email-marketing-automation",
    short: "Email & automation",
    title: "Email Marketing and Automation",
    icon: "email",
    description:
      "Keep interested people engaged with helpful emails and timely follow-ups, while reducing manual work.",
    for: "Businesses that receive enquiries but struggle to follow up consistently or stay in touch with customers.",
    problem:
      "Enquiries can go quiet when replies are late or follow-up stops. A planned email sequence keeps the conversation going.",
    includes: [
      "Email strategy",
      "A clear way for people to sign up",
      "Welcome emails",
      "Helpful follow-up emails for potential customers",
      "Promotional email campaigns",
      "Customer groups for more relevant messages",
      "Automated email sequences",
      "Review of what’s working",
    ],
    benefit:
      "Help people understand your offer, keep follow-up consistent, and reduce repetitive work.",
  },
] as const;
export const categories = [
  "AI Marketing",
  "Digital Marketing",
  "Meta Ads",
  "Email Marketing",
] as const;
