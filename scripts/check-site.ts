import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const connected = process.env.CHECK_FORM_CONNECTED !== "false";
const articleSlugs = [
  "start-using-ai-in-marketing",
  "how-ai-is-transforming-digital-marketing-for-small-businesses",
  "prepare-for-facebook-instagram-ads",
  "email-marketing-enquiries-to-customers",
  "plan-your-marketing-around-enquiries",
];
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  headless: true,
});
const context = await browser.newContext({ reducedMotion: "reduce" });
const page = await context.newPage();
const errors: string[] = [];
page.on("pageerror", (error) => errors.push(error.message));
const routes = [
  "/",
  "/about",
  "/services",
  "/blog",
  "/contact",
  "/contact?intent=consultation",
  "/privacy",
];
const links = new Set<string>();
const titles = new Set<string>();
fs.mkdirSync("test-results", { recursive: true });
try {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(`${base}${route}`);
      assert.equal(response?.status(), 200, `${route} at ${width}`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page.locator("main h1").count(),
        1,
        `one h1: ${route}`,
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        true,
        `no overflow: ${route} at ${width}`,
      );
      const ctas = page.getByRole("link", {
        name: "Book a Free Consultation Call",
        exact: true,
      });
      for (const cta of await ctas.all())
        assert.equal(
          await cta.getAttribute("href"),
          "/contact?intent=consultation#enquiry",
        );
      const accessibility = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        accessibility.violations.map((v) => ({
          id: v.id,
          description: v.description,
          nodes: v.nodes.map((n) => n.target),
        })),
        [],
        `accessibility: ${route} at ${width}`,
      );
      if (width === 1440) {
        const title = await page.title();
        if (route !== "/contact?intent=consultation") {
          assert.ok(!titles.has(title), `unique title: ${route}`);
          titles.add(title);
        }
        assert.ok(
          await page
            .locator('meta[name="description"]')
            .getAttribute("content"),
        );
        for (const href of await page
          .locator("a[href]")
          .evaluateAll((els) => els.map((el) => el.getAttribute("href")!)))
          if (href.startsWith("/") || href.startsWith("#"))
            links.add(href.startsWith("#") ? `${route}${href}` : href);
      }
      await page.screenshot({
        path: `test-results/${width}-${route.split("?")[0].replace(/\//g, "") || "home"}${route.includes("?") ? "-consultation" : ""}.png`,
        fullPage: true,
      });
    }
    console.log(
      `PASS all pages, responsive layout and axe checks at ${width}px`,
    );
  }
  for (const href of links) {
    const url = new URL(href, base);
    const response = await page.request.get(url.toString());
    assert.equal(response.status(), 200, `link: ${href}`);
    await page.goto(url.toString());
    if (url.hash)
      assert.equal(
        await page.locator(`[id="${url.hash.slice(1)}"]`).count(),
        1,
        `anchor: ${href}`,
      );
  }
  console.log(`PASS ${links.size} internal navigation and CTA destinations`);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(base);
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").textContent(), "Skip to content");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(":focus").getAttribute("id"), "main-content");
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page
      .getByRole("button", { name: "Close navigation" })
      .getAttribute("aria-expanded"),
    "true",
  );
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").textContent(), "Home");
  await page.keyboard.press("Escape");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.equal(
    await menu.evaluate((el) => el === document.activeElement),
    true,
  );
  await menu.click();
  await page
    .getByRole("navigation", { name: "Main navigation", exact: true })
    .getByRole("link", { name: "Services", exact: true })
    .click();
  await page.waitForURL("**/services");
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.equal(
    await page
      .locator('#main-navigation a[href="/services"]')
      .getAttribute("aria-current"),
    "page",
  );
  await page.goto(base);
  await page.waitForLoadState("networkidle");
  const firstQuestion = page.locator("summary").first();
  await firstQuestion.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("details").first().getAttribute("open"), "");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base);
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("link", { name: "Book a Free Consultation Call", exact: true })
    .first()
    .click();
  await page.waitForURL("**/contact?intent=consultation#enquiry");
  assert.ok(
    await page
      .getByRole("heading", { name: "Request your free consultation" })
      .isVisible(),
  );
  assert.ok(
    await page
      .getByText("Send your request and I’ll follow up by email", {
        exact: false,
      })
      .isVisible(),
  );
  if (!connected)
    assert.ok(
      await page
        .getByRole("button", { name: "Online form currently unavailable" })
        .isDisabled(),
    );
  console.log(
    "PASS keyboard navigation, mobile menu and consultation request flow",
  );
  await page.goto(`${base}/blog`);
  const cards = page.locator(".article-card");
  const total = await cards.count();
  assert.ok(total >= articleSlugs.length);
  for (const category of [
    "AI Marketing",
    "Digital Marketing",
    "Meta Ads",
    "Email Marketing",
  ]) {
    await page.getByRole("button", { name: category, exact: true }).click();
    await expect(
      page.getByRole("button", { name: category, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    assert.ok((await cards.count()) > 0);
    for (const value of await cards
      .locator(".article-category")
      .allTextContents()) {
      assert.equal(value, category);
    }
  }
  const search = page.getByRole("searchbox");
  await search.fill("neighbourhood");
  await expect(cards).toHaveCount(0);
  await expect(page.getByText("No articles match your filters.")).toBeVisible();
  await page.getByRole("button", { name: "All Topics" }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Using AI");
  for (const term of ["facebook", "follow-up journey", "digital marketing"]) {
    await search.fill(term);
    await expect(cards).not.toHaveCount(0);
  }
  await page.getByRole("button", { name: "Clear Filters" }).click();
  await expect(search).toHaveValue("");
  await expect(cards).toHaveCount(total);
  await page
    .getByRole("link", { name: /Read More: How Small Businesses/ })
    .click();
  await expect(page).toHaveURL(/start-using-ai-in-marketing$/);
  for (const slug of articleSlugs) {
    const response = await page.goto(`${base}/blog/${slug}`);
    assert.equal(response?.status(), 200);
    const toc = page.getByRole("navigation", { name: "Table of contents" });
    const anchor = toc.getByRole("link").first();
    const id = await anchor.getAttribute("href");
    await anchor.click();
    assert.ok(page.url().endsWith(id!));
    await expect(page.locator(id!)).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Related articles" }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Share this article" })
        .getByRole("link"),
    ).toHaveCount(4);
    const cover = page.locator(".article-cover img");
    await cover.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        cover.evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      a11y.violations.map((v) => v.id),
      [],
      `article a11y ${slug}`,
    );
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        true,
      );
    }
  }
  assert.equal(
    (await page.goto(`${base}/blog/unknown-article-slug`))?.status(),
    404,
  );
  const unknown = await page.goto(`${base}/does-not-exist`);
  assert.equal(unknown?.status(), 404);
  assert.ok(await page.getByRole("link", { name: "Back to Home" }).isVisible());
  const sitemap = await (await page.request.get(`${base}/sitemap.xml`)).text();
  for (const slug of articleSlugs) assert.ok(sitemap.includes(slug));
  assert.equal(
    (await page.request.get(`${base}/opengraph-image`)).status(),
    200,
  );
  assert.equal((await page.request.get(`${base}/icon`)).status(), 200);
  const invalid = await page.request.post(`${base}/api/enquiry`, {
    headers: { origin: base },
    data: { email: "invalid" },
  });
  assert.equal(invalid.status(), 422);
  if (connected) {
    await page.goto(`${base}/contact?intent=consultation#enquiry`);
    await page.waitForLoadState("networkidle");
    const submit = page.getByRole("button", {
      name: "Request My Free Consultation",
    });
    await submit.click();
    await expect(page.locator("#fullName")).toBeFocused();
    await page.getByLabel("Full name", { exact: false }).fill("Browser Test");
    await page.getByLabel("Email address", { exact: false }).fill("invalid");
    await submit.click();
    assert.ok(
      await page
        .getByText("Please enter a valid email address.", { exact: true })
        .isVisible(),
    );
    await page
      .getByLabel("Email address", { exact: false })
      .fill("test@example.com");
    await page
      .getByLabel("Website or social media link", { exact: false })
      .fill("javascript:alert(1)");
    await submit.click();
    assert.ok(
      await page
        .getByText("Use a full link beginning with https:// or http://.", {
          exact: true,
        })
        .isVisible(),
    );
    await page
      .getByLabel("Website or social media link", { exact: false })
      .fill("https://example.com");
    await page
      .getByLabel("Service of interest", { exact: false })
      .selectOption("Meta Ads");
    await page
      .getByLabel("Business goals or message", { exact: false })
      .fill("This is an isolated local browser test.");
    await page
      .getByLabel("Phone or WhatsApp number", { exact: false })
      .fill("123");
    await submit.click();
    await expect(page.locator("#phone-error")).toContainText(
      "Enter a valid phone or WhatsApp number",
    );
    await page
      .getByLabel("Phone or WhatsApp number", { exact: false })
      .fill("+977 9704831121");
    let calls = 0;
    await page.route("**/api/enquiry", async (route) => {
      calls++;
      const sent = route.request().postDataJSON();
      assert.equal(sent.fullName, "Browser Test");
      assert.equal(sent.email, "test@example.com");
      assert.equal(sent.phone, "+977 9704831121");
      assert.equal(sent.service, "Meta Ads");
      assert.equal(sent.message, "This is an isolated local browser test.");
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.fulfill({
        status: 502,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Test provider failure. Your details are still here.",
        }),
      });
    });
    await submit.click();
    assert.ok(
      await page
        .getByRole("button", { name: "Sending your request…" })
        .isDisabled(),
    );
    await page.locator(".enquiry-panel").getByRole("alert").waitFor();
    await expect(submit).toBeEnabled();
    assert.equal(calls, 1);
    assert.equal(
      await page.getByLabel("Full name", { exact: false }).inputValue(),
      "Browser Test",
    );
    assert.equal(
      await page
        .getByLabel("Business goals or message", { exact: false })
        .inputValue(),
      "This is an isolated local browser test.",
    );
    await page.unroute("**/api/enquiry");
    // An incomplete provider setup is a failure, never a delivered enquiry.
    await page.route("**/api/enquiry", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          message:
            "The email provider needs attention. Your details are still here.",
        }),
      }),
    );
    await submit.click();
    await expect(
      page.locator(".enquiry-panel").getByRole("alert"),
    ).toContainText("email provider needs attention");
    await expect(submit).toBeEnabled();
    await expect(page.locator("#fullName")).toHaveValue("Browser Test");
    await page.unroute("**/api/enquiry");
    for (const failure of [
      {
        status: 503,
        contentType: "text/html",
        body: "<html>Upstream server error</html>",
      },
      {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accepted: "true",
          message: "Unexpected response",
        }),
      },
    ]) {
      await page.route("**/api/enquiry", (route) => route.fulfill(failure));
      await Promise.all([
        page.waitForResponse(
          (response) =>
            response.url().endsWith("/api/enquiry") &&
            response.status() === failure.status,
        ),
        submit.click(),
      ]);
      await expect(
        page.locator(".enquiry-panel").getByRole("status"),
      ).toContainText("I couldn’t confirm delivery.");
      await expect(submit).toBeEnabled();
      await expect(page.getByLabel("Full name", { exact: false })).toHaveValue(
        "Browser Test",
      );
      await expect(page.locator("form")).toBeVisible();
      await page.unroute("**/api/enquiry");
    }
    await page.route("**/api/enquiry", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accepted: false,
          formSubmitHandoff: true,
          message: "Continue in FormSubmit to send your request.",
        }),
      }),
    );
    await submit.click();
    const handoff = page.getByRole("form", { name: "FormSubmit verification" });
    await expect(handoff).toBeVisible();
    await expect(handoff).toHaveAttribute(
      "action",
      "https://formsubmit.co/dddigital09@gmail.com",
    );
    await expect(page.locator("#fullName")).toHaveValue("Browser Test");
    let submittedFields: URLSearchParams | undefined;
    const endpoint = "https://formsubmit.co/dddigital09@gmail.com";
    const browserContext = page.context();
    await browserContext.route(endpoint, async (route) => {
      submittedFields = new URLSearchParams(route.request().postData() || "");
      await route.fulfill({
        contentType: "text/html",
        body: "<h1>Simulated provider verification</h1>",
      });
    });
    const [verificationPage] = await Promise.all([
      browserContext.waitForEvent("page"),
      handoff.getByRole("button", { name: "Continue with FormSubmit" }).click(),
    ]);
    await expect(
      verificationPage.getByRole("heading", {
        name: "Simulated provider verification",
      }),
    ).toBeVisible();
    assert.equal(submittedFields?.get("name"), "Browser Test");
    assert.equal(
      submittedFields?.get("message"),
      "This is an isolated local browser test.",
    );
    assert.equal(submittedFields?.has("_captcha"), false);
    await expect(
      page.getByRole("button", { name: "FormSubmit opened" }),
    ).toBeDisabled();
    await expect(page.getByText("Thank you for getting in touch.")).toHaveCount(
      0,
    );
    await verificationPage.close();
    await page
      .getByLabel("Full name", { exact: false })
      .fill("Browser Test updated");
    await expect(handoff).toHaveCount(0);
    await page.unroute("**/api/enquiry");
    await browserContext.unroute(endpoint);
    await page.route("**/api/enquiry", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          accepted: true,
          message:
            "Test provider accepted the request. A call has not yet been booked.",
        }),
      }),
    );
    await submit.click();
    await page
      .getByText("Thank you for getting in touch.", { exact: true })
      .waitFor();
    assert.equal(await page.locator("form").count(), 0);
    console.log(
      "PASS connected form validation, duplicate prevention, preserved failure data and confirmed acceptance UI (HTTP fixtures only)",
    );
  }
  assert.deepEqual(errors, [], "no browser runtime errors");
  console.log(
    `PASS keyboard, menu, booking flow, blog filters, article navigation, sitemap, assets and form server validation`,
  );
} catch (error) {
  await page.screenshot({ path: "test-results/failure.png", fullPage: true });
  throw error;
} finally {
  await browser.close();
}
