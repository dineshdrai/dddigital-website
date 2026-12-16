import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  headless: true,
});
try {
  const context = await browser.newContext({
    reducedMotion: "no-preference",
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base);
  await expect(page.locator("html")).toHaveAttribute("data-motion", "active");
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  assert.deepEqual(
    accessibility.violations.map((violation) => violation.id),
    [],
    "accessibility with motion enabled",
  );
  await page.locator(".growth-stage").hover({ position: { x: 40, y: 100 } });
  await expect
    .poll(() =>
      page
        .locator(".growth-stage")
        .evaluate((element) => element.style.getPropertyValue("--tilt-y")),
    )
    .not.toBe("0deg");
  const spark = page.getByRole("button", { name: "Try a little spark" });
  await spark.click();
  await expect(page.locator(".spark-message")).toHaveText(
    "Small steps. Fresh ideas.",
  );
  await expect(page.locator(".spark-particle")).toHaveCount(8);
  await expect(page.locator(".spark-particle").first()).toHaveCSS(
    "animation-name",
    "little-spark",
  );
  await spark.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".spark-message")).toHaveText(
    "A little clarity goes a long way.",
  );
  const approach = page.locator(".approach-panel");
  await expect(approach).toHaveAttribute("data-reveal", "pending");
  await approach.scrollIntoViewIfNeeded();
  await expect(approach).toHaveAttribute("data-reveal", "shown");
  await expect(approach).toHaveCSS("opacity", "1");
  await expect
    .poll(() =>
      page
        .locator("html")
        .evaluate((element) =>
          Number(element.style.getPropertyValue("--scroll-progress")),
        ),
    )
    .toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "Pause animations" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  await expect(page.locator('[data-reveal="pending"]')).toHaveCount(0);
  await expect(page.locator(".outcome").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator(".growth-visual")).toHaveCSS("transform", "none");
  await page.getByRole("button", { name: "Resume animations" }).click();
  await expect(page.locator(".outcome").first()).toHaveCSS(
    "animation-name",
    "note-float",
  );
  await page.goto(`${base}/services`);
  await expect(page.locator("html")).toHaveAttribute("data-motion", "active");
  await page.locator(".service-detail").last().scrollIntoViewIfNeeded();
  await expect(
    page.locator(".service-detail").last().locator('[data-reveal="shown"]'),
  ).toHaveCount(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  await expect(page.locator(".motion-toggle")).toHaveCount(0);
  await expect(page.locator('[data-reveal="pending"]')).toHaveCount(0);
  await page.goto(base);
  await spark.click();
  await expect(page.locator(".spark-message")).toHaveText(
    "Small steps. Fresh ideas.",
  );
  await expect(page.locator(".spark-particle").first()).toHaveCSS(
    "display",
    "none",
  );
  await expect(page.locator(".outcome").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      `overflow at ${width}`,
    );
    await page.screenshot({ path: `test-results/playful-${width}.png` });
    await page.locator(".final-cta").scrollIntoViewIfNeeded();
    await expect(page.locator(".final-inner")).toHaveCSS("opacity", "1");
  }
  assert.deepEqual(errors, [], "browser runtime errors");
  await context.close();
  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await noScript.newPage();
  await staticPage.goto(base);
  await expect(staticPage.locator(".approach-panel")).toHaveCSS("opacity", "1");
  await expect(staticPage.locator(".final-cta a")).toHaveAttribute(
    "href",
    "/contact?intent=consultation#enquiry",
  );
  await noScript.close();
  console.log(
    "PASS scroll reveals, pointer response, spark button and keyboard use, pause/resume, route changes, reduced motion, four viewport widths, and visible content without JavaScript",
  );
} finally {
  await browser.close();
}
