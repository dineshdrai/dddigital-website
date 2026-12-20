# Dinesh D Digital

A local-first personal portfolio and lead generation website for Dinesh Dewan Rai. Built with Next.js App Router, TypeScript, Tailwind CSS, and locally served variable fonts. Analytics loads only when enabled and a visitor opts in.

## Run and preview

Use Node.js 20.9 or later (Node 24 was used for validation).

```sh
npm ci
cp .env.example .env.local
npm run dev
```

For everyday use on your Mac, double-click **Open Dinesh D Digital.command** in this project folder. It starts the local server if needed, checks that the website responds, and opens http://127.0.0.1:3000. It reuses an existing healthy preview and leaves the server running when the launcher closes. From a project terminal, `npm run preview` starts the same checked preview; `npm run preview -- --open` also opens it in your browser.

`ERR_CONNECTION_REFUSED` means no application is accepting connections at that address. After restarting the computer, run the launcher again. The launcher does not install a login service or publish the website. Startup output is in ignored `test-results/preview-server.log`. If another application occupies port 3000, the helper reports it without stopping that application. `npm run dev -- --port 3000` remains available for an attached development session.

The home, about, services, blog, contact, privacy, and 404 pages work at their own URLs.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Run the production build before the standalone TypeScript check on a fresh checkout so Next.js can generate its route types. `npm run dev` also generates those types.

## Personal information and content

- Edit `src/lib/site.ts` for the name, brand, title, email, location, WhatsApp number, navigation, social profiles, consultation wording, and services. The WhatsApp link uses Nepal's +977 country code based on Nakhipot; confirm this before launch.
- `socialLinks` starts empty. Add only real HTTPS profiles, e.g. `{ label: "LinkedIn", url: "https://www.linkedin.com/in/your-profile" }`. Unconfigured social links are hidden.
- Edit page content in `src/app/page.tsx`, `src/app/about/page.tsx`, and the corresponding route directories. Shared elements live in `src/components`. Styles and responsive rules live in `src/app/globals.css`.
- There is no portrait, stock person, testimonial, invented performance result, or placeholder scheduler.
- All fonts and artwork are served locally. The active logo is `public/brand/dinesh-d-digital-logo-teal.svg`, which embeds the recoloured PNG and normalises its coloured details to the exact brand teal `#126A5D` while preserving the dark lettering and transparency. It appears in the header, footer, home page, browser icon, and social share image. CSS viewports omit its transparent outer margins; the favicon uses its teal monogram. The recoloured bitmap is kept at `public/brand/dinesh-d-digital-logo.png`. To change the logo layout, also adjust the viewports in `src/app/globals.css` and metadata image files. The hero illustration is an original CSS/SVG composition. The social share image is generated in `src/app/opengraph-image.tsx`.

## FormSubmit enquiry emails

The selected provider is **FormSubmit**, sending consultation requests and enquiries to **dddigital09@gmail.com**. The existing form, fields, design and consultation-request flow are preserved. FormSubmit needs no account, API key, sending-domain setup or Resend configuration.

### The complete setup

1. Submit one test using the website’s Contact form.
2. If FormSubmit confirms that activation is required, open **dddigital09@gmail.com**, find its **Activate Form** email (including Spam), and click the activation link.
3. Return to the same website address, submit another test, and confirm the enquiry arrives with every field. A consultation request does not reserve a call time.

A timeout or provider server error leaves delivery unconfirmed. An enquiry can arrive even when FormSubmit’s response is lost, so check the receiving inbox before repeating the submission. Old activation links for another email or website do not verify the current inbox.

The local server selects FormSubmit through `EMAIL_PROVIDER=formsubmit` in ignored `.env.local`; FormSubmit is also the default if no provider is specified. Existing Resend credentials are preserved privately but are unused. The recipient is centralised in `src/lib/site.ts`. Changing the recipient or website origin may require another activation.

### Checks and real tests

```sh
npm run email:check
npm run test:form:live
```

The first command checks configuration without sending. The second explicitly submits **one real enquiry through the existing website form** and records its HTTP response, screenshot and acceptance status under ignored `test-results/`. It fills every field. `npm run email:test` sends a single direct server-side test instead. Do not run these real-send commands repeatedly without a reason.

The Next.js route `POST /api/enquiry` still validates fields, origin, request size, the honeypot and timing, applies rate limits and verifies optional Turnstile. It forwards every field, the visitor’s reply-to address, subject, request reference and trusted form URL as a URL-encoded POST to the fixed standard FormSubmit endpoint. The AJAX endpoint was replaced after repeated timeouts; a real standard-endpoint test took 21.6 seconds, exceeding the previous 15-second limit. FormSubmit now has a 40-second server timeout, with 55 seconds allowed in the browser for spam verification and delivery processing. There is no automatic fallback that could duplicate an uncertain submission. Provider CAPTCHA is disabled for this server request, with the website’s spam checks retained.

Success requires a successful HTTP response and FormSubmit’s explicit HTML acknowledgement: its “Thanks!” heading and “The form was submitted successfully. Return to original site:” paragraph. If the provider returns JSON instead, explicit `success: "true"` or boolean `true` is required. Generic HTTP 200 pages, CAPTCHA pages, incomplete acknowledgements, the string `"false"`, malformed replies, activation notices, redirects and timeouts never count as acceptance. Pending activation returns 503. FormSubmit connection timeouts return 504 and server failures return 502, with a pending confirmation message for either. The form preserves entered details. Identical concurrent requests are coalesced in process memory, and an identical retry with the same request reference is held for two minutes after an uncertain response. The site does not automatically resend an enquiry.

Provider acceptance is not proof of inbox receipt. The business inbox owner must confirm that the test arrived, unless an authorised connection to that same inbox is available. The currently connected Gmail account is different. No API secrets are needed for FormSubmit; no visitor details or provider response bodies are logged. FormSubmit may retain submissions in its systems; the website stores no enquiries in a database.

If FormSubmit explicitly rejects the server request with HTTP 403, the form offers **Continue with FormSubmit** after validating the request. This opens FormSubmit’s standard form submission in a new tab with its verification enabled. The original tab retains the details and directs the visitor to FormSubmit for confirmation. A timeout or server failure does not offer this retry, because the original enquiry might already have been delivered.

References: [FormSubmit setup](https://formsubmit.co/), [options](https://formsubmit.co/documentation), and [activation/troubleshooting](https://formsubmit.co/help).

<details>
<summary>Previously prepared Resend integration (inactive)</summary>

Use this only if explicitly switching to Resend later. `npm run email:setup -- --resend` starts the hidden-key prompt and selects Resend in `.env.local`. No existing credentials have been deleted.

### Resend setup (inactive)

The consultation form now uses the Next.js **Node.js** route `POST /api/enquiry` and Resend’s authenticated HTTPS email API. The recipient is **dddigital09@gmail.com**, centrally configured in `src/lib/site.ts`. Resend is available only when explicitly selected. The existing form design, field labels, client validation, loading state and booking-request flow are preserved.

### Private account setup

1. Create a Resend account. For a first local test using `onboarding@resend.dev`, the account email must be **dddigital09@gmail.com**, because Resend’s test sender can only deliver to its account email.
2. In [Resend API Keys](https://resend.com/api-keys), create a **Sending access** API key. Restrict it to the intended sending domain when appropriate. Do not paste it into chat or frontend code.
3. For production, add and verify a domain in Resend and use an address on that domain as `EMAIL_FROM`. A Gmail receiving address is not a verified sending domain. You can use `onboarding@resend.dev` for the restricted local test described above.
4. From this project folder, run the private setup prompt:

```sh
npm run email:setup
npm run email:check
```

The prompt hides the API key as you enter it, validates the sender format and writes `.env.local` atomically with owner-only permissions. It preserves unrelated settings and removes obsolete provider settings. Setup does **not** send an email. `.env.local` is ignored by Git. You can also configure these **server-only** variables directly:

```dotenv
RESEND_API_KEY=your_private_resend_sending_key
EMAIL_FROM=Dinesh D Digital <sender@your-verified-domain.example>
```

Use real values from your own account. Never prefix either variable with `NEXT_PUBLIC_`. No sender or recipient supplied by the visitor overrides these settings. API keys are not passed to client components, included in email content or logged.

5. Restart the local preview after changing credentials. On a deployed site, configure the same values in its server environment and restart/redeploy separately. Deployment has not been requested here.

### Verify actual acceptance and inbox receipt

```sh
npm run test:form:live
```

This explicitly sends **one real test consultation request through the existing browser form**. It fills name, email, business, website, phone, service and message. A report and screenshot are written under ignored `test-results/`, recording the website HTTP status and, if accepted, Resend’s HTTP status and email ID. `BASE_URL` selects another local port.

Alternatively, `npm run email:test` sends a single clearly labelled real test directly through the server integration. Both real-send commands refuse to proceed without credentials. They exit with code 1 for missing settings or failed/unconfirmed acceptance. They never count a mock result as real delivery.

Success means Resend returned a successful HTTP response and a non-empty email ID. It means **accepted for delivery**, not confirmed inbox receipt. Check the corresponding email in Resend’s dashboard for delivery events and verify the message actually arrived at **dddigital09@gmail.com**, including Spam. Check all submitted fields and confirm Reply addresses the visitor. The Gmail connection previously used in this chat is a different account, so it cannot verify this business inbox without the appropriate authorised account connection or confirmation from the inbox owner.

### Validation, formatting and failure behaviour

The form and API route share the validation schema. Required fields are full name, email, service and message. Business name, website/social link and phone remain optional and are validated when supplied. The route verifies origin, payload size, the hidden spam field, completion timing and rate limits, plus Turnstile when configured.

Resend receives an escaped HTML email and a plain-text version, with all form fields, the request reference and source URL. The recipient and authorised sender come from server settings; the visitor’s email is Reply-To. Failed requests retain entered details and give accessible feedback. The client locks submission while sending and removes the form only after confirmed acceptance. No appointment is claimed to be booked.

Provider idempotency keys protect retries, including uncertain network responses, for Resend’s documented 24-hour period. Concurrent identical requests are also coalesced in process memory. Provider errors, malformed responses, redirects and timeouts never produce success. Server logs include only the provider, failure category and HTTP status, excluding email contents and secrets. Until credentials are configured, the existing unavailable form state remains honest and the API returns 503 without attempting delivery.

References: [Resend Send Email API](https://resend.com/docs/api-reference/emails/send-email), [API keys](https://resend.com/docs/dashboard/api-keys/introduction), and [test-sender restrictions](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).

</details>

### Optional stronger spam protection

To enable Cloudflare Turnstile, set **both**:

```dotenv
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_public_site_key
TURNSTILE_SECRET_KEY=your_private_secret_key
```

Configure allowed hostnames in Cloudflare for your domain and local test hostname. The public key is safe in the browser; the secret is verified only on the server. A missing or failed token blocks submission when enabled. Restart/rebuild after changing public variables.

The widget uses the compact layout to fit narrow mobile forms. See [Cloudflare widget configurations](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/) for the provider's options.

The included rate limiter is bounded, in-memory protection per server process. On a multi-instance or serverless host, configure a shared edge/WAF rate limit for `POST /api/enquiry`, and ensure the host overwrites `x-forwarded-for` with trusted request information. Production forms benefit from Turnstile. No enquiries are saved in a website database; they remain in the email account/provider systems. Review the supplied privacy information to reflect your actual provider and retention practices before launch.

## Consultation flow

No scheduler URL was provided. Every main CTA currently goes to:

`/contact?intent=consultation#enquiry`

That form asks for a consultation request and explains that Dinesh will follow up by email to arrange a time. It never claims to reserve a slot. Visible email and WhatsApp links provide a direct alternative when the form service is unavailable.

To use a real scheduler, set `NEXT_PUBLIC_BOOKING_URL` to its full HTTPS URL. Restart/rebuild. Every consultation CTA then uses that same URL, including the one on Contact. The scheduler opens as a normal accessible link; email and WhatsApp remain available if the scheduler cannot load. No third-party embed is used.

## Blog editing and publishing

The blog reads from a SQLite-compatible database. The four guides in `content/blog` seed a local database on the first run. Editing the seed files alone does not change existing database records.

### Add or edit a guide

1. Write your article in a Markdown file using the front matter below. Use `##` for sections and `###` for subsections. Open with a short introduction, include examples and practical steps, and close with an action the reader can take.
2. Save the file with `npm run blog -- save path/to/article.md`. A new slug adds an article. An existing slug updates the article at that URL, including its publication status.
3. Run `npm run blog -- list` to see your articles. To edit an existing guide, export it with `npm run --silent blog -- export article-slug > article.md`, edit it, then save it with the command above.
4. Use `npm run blog -- publish article-slug` when ready or `npm run blog -- unpublish article-slug` to take it offline. Keep the same slug when you edit an article so existing links keep working.

```yaml
---
title: "Your article title"
slug: "your-article-slug"
category: "AI Marketing"
excerpt: "A brief, useful description."
date: "2026-12-20"
published: false
image: "/blog/ai-workflow.webp"
imageAlt: "Illustration of a three-step AI drafting workflow"
---
```

Use one of AI Marketing, Digital Marketing, Meta Ads, or Email Marketing. Use a date in `YYYY-MM-DD` format. Public routes, search, related articles, and the sitemap include only published articles whose dates have arrived in UTC. For a local draft preview, set `BLOG_DRAFT_PREVIEWS=true` in `.env.local` and open `/blog/your-article-slug` in development. Use a public HTTPS image URL for a new cover on a running hosted site. Images stored in `public/blog` ship with a site deployment.

### Manage the hosted blog

Local development uses `.blog.sqlite`. A serverless deployment without a remote database uses the built-in guide snapshot. Connect a persistent libSQL database, such as Turso Cloud, for editing and publishing updates without redeploying the website.

1. Create a libSQL database and provision separate read and write credentials.
2. Locally, put `BLOG_DATABASE_URL` and `BLOG_DATABASE_WRITE_TOKEN` in your ignored `.env.local`. Run `npm run blog -- seed` once to create the table and add the four guides. Seeding skips existing slugs.
3. In Vercel, set `BLOG_DATABASE_URL` and `BLOG_DATABASE_READ_TOKEN` for the intended environment, then deploy. Keep the write token on your publishing machine. If using the same database to run the site locally, add the read token to `.env.local` as well.
4. Use the editing commands above from your publishing machine. Changes take effect on new requests. Refresh an open listing after publishing, unpublishing, or editing a guide.

## Domain and SEO

Set `NEXT_PUBLIC_SITE_URL` to the real production HTTPS origin, e.g. `https://your-real-domain.example`, then rebuild. Do not use a placeholder in production. This activates canonical URLs, sitemap entries, and indexing. Without a production URL, the site defaults to noindex, robots disallow, and an empty sitemap to keep a local preview out of search.

Unique page titles and descriptions, Open Graph/social cards, article metadata, and verified person/business/service structured data are included. Drafts have no public structured article data. No claims about qualifications, reviews, street address, or results are added.

## Deploy only when ready

This project has **not** been deployed. When you decide to publish:

1. Choose a host with Next.js **Node.js server support** (for example Vercel or a Node/container host). A static-only export cannot run the email endpoint.
2. Add the production environment variables in the host's settings. Public variables are embedded at build time; set `EMAIL_PROVIDER=formsubmit` for the selected provider.
3. Install with `npm ci`, run the checks, and run `npm run build`. For a Node host, run `npm start` behind HTTPS with a reverse proxy to localhost port 3000. Set `PORT` if needed. Use the platform's native Next.js settings on managed hosts.
4. Verify the domain, FormSubmit activation, optional spam protection hostnames, provider acceptance **and inbox receipt**, WhatsApp number, scheduler, privacy text, canonical URLs, sitemap, mobile layouts, and navigation on the live origin.
5. Verify the published blog listing, article URLs, and sitemap. Connect the hosted blog database for editorial updates between deployments.

No secrets are needed to browse or build locally. Confirm FormSubmit activation and inbox receipt before launch. Actual scheduler bookings cannot be tested without a real scheduler URL.

## Playful interactions and accessibility

The site uses one-time scroll reveals, gently floating hero cards, a pointer-responsive illustration, paper-style card interactions, hand-drawn accents, and a small “Try a little spark” button. The spark button works with a mouse, touch, and keyboard and announces its short message to screen readers.

Visitors can pause movement with the fixed pause control (an icon on phones). The site automatically respects `prefers-reduced-motion`, including preference changes while browsing. Content starts visible in the server-rendered HTML; JavaScript only prepares off-screen elements for reveal. No scrolling is intercepted, and the site uses no animation libraries.

Edit `src/components/playful-growth.tsx` for the spark messages and pointer interaction, `src/components/motion-effects.tsx` for scroll reveals and the pause control, and the final section of `src/app/globals.css` for visual details. Run `npm run test:motion` against the local server to verify pointer response, keyboard use, pause/resume, reduced motion, navigation, mobile widths, and visibility without JavaScript. Set `BASE_URL` to test a different local port.

## Browser checks

`npm run test:browser` runs Playwright against an already-running server (default `http://127.0.0.1:3000`). It uses installed Google Chrome by default; set `PLAYWRIGHT_CHANNEL` for another installed compatible browser. The script checks all pages at 375, 768, 1024, and 1440 pixels, overflow, main CTA destinations, internal routes/anchors, mobile menu, keyboard access, accessibility rules, and form behaviour. Screenshots are saved under ignored `test-results/`.

Use `BASE_URL` to target another local port. Use `CHECK_FORM_CONNECTED=false` while awaiting Resend credentials. On an isolated server with nonfunctional test-only Resend credentials, the enabled form is checked by default, with every valid browser submission intercepted. These fixtures exercise validation, duplicate prevention, provider setup errors, failure retention and accepted-only success without sending email. Set `CHECK_FORM_CONNECTED=false` only to check a deliberately unavailable form. Fixtures are not evidence of real email delivery.

## Current verification

The local server has been switched back to FormSubmit for **dddigital09@gmail.com**. The build, lint, TypeScript and 19 automated tests passed. Browser layout/accessibility checks passed at 375, 768, 1024 and 1440px, with navigation, field validation, duplicate prevention, retained details after errors and success feedback checked using HTTP fixtures. Fixtures do not prove real email delivery.

On 17 December, the consultation form delivered a labelled test to the Inbox of **dddigital09@gmail.com** despite the website timing out while waiting for FormSubmit’s response. The timestamp and request reference in the received message identified the test. A separate timing check received HTTP 500 from FormSubmit. Slow or failed acknowledgements are now shown as unconfirmed delivery, and immediate repeats of the same request are suppressed. FormSubmit support has been contacted about the intermittent responses. The previously prepared Resend implementation is retained but inactive.

No form markup, logo, layout, navigation, blog publication status or animations were changed. The privacy notice identifies the selected provider. Nothing has been deployed.

## Logo colour edit

The built-in image editing tool produced the teal PNG from the supplied logo. Prompt: “Replace all gold/yellow/brown details with solid teal #126A5D; preserve the logo design, lettering, layout, and transparent background.” The SVG wrapper then normalises the edited coloured areas to the exact sRGB brand value for consistent rendering. Both final assets are in `public/brand/`; the original file on your Desktop is unchanged.


## Google Analytics

The site uses GTM-MN7FBJLL to load the Google tag for G-5QV8QME0JT after analytics consent. The root layout covers public routes and future articles. The app pushes one `ddd_page_view` event on initial load and each pathname transition. The container forwards that event to GA4. The event excludes query strings and fragments.

1. In Tag Manager, configure one Google tag for G-5QV8QME0JT on Initialization – All Pages, with `send_page_view` set to Boolean `false`. Configure one GA4 Event tag for the same ID with event name `page_view`, triggered by the custom event `ddd_page_view`. Map the three event parameters `page_location`, `page_title`, and `page_referrer` to matching Data Layer Variables. Use `analytics_storage` as an additional consent requirement for the tags. Publish the container after reviewing and removing competing page-view triggers for this stream.
2. In GA4, open Admin → Data Streams → your web stream. Turn off Enhanced measurement for this page-view-only setup, including automatic history-based page views and Form interactions. In the Google tag settings, turn off Allow user-provided data capabilities, including automatic detection. Keep Google signals and ads personalisation off. Review all published GTM tags to confirm they fit the site's analytics consent.
3. Once those settings are verified, set the server-side Vercel Production variable `GA4_CONTAINER_READY=true` and redeploy. The consent banner lets visitors opt in. They can withdraw through Privacy. Keep the variable off on production until the container is ready.
4. In a clean browser session, connect the live site in Google Tag Assistant. Confirm the container is absent before consent. Click Allow analytics, then visit Home, Services, Blog, and an article without refreshing, and go Back. Check for one `page_view` per transition for G-5QV8QME0JT. Inspect `page_location` for the expected URLs. In GA4 Admin → DebugView, confirm receipt, then check Reports → Realtime.
5. On Privacy, select Decline analytics. The page reloads and the tag should stay absent during subsequent navigation.
