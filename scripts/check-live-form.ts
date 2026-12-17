import { chromium, expect } from "@playwright/test";
import fs from "node:fs";
import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd(), true);
const { site } = await import("../src/lib/site");
const { readEmailConfiguration } = await import("../src/lib/email-config");
if (!readEmailConfiguration().configured) {
  console.error("Email configuration is missing. No enquiry was sent.");
  process.exit(1);
}

// Explicit opt-in command: this submits ONE real enquiry to the business inbox.
// Standard browser checks intercept submissions and never send email.
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
  headless: true,
});
const browserErrors: string[] = [];
const consoleErrors: string[] = [];
const httpErrors: { path: string; status: number }[] = [];
const networkFailures: string[] = [];
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      httpErrors.push({
        path: new URL(response.url()).pathname,
        status: response.status(),
      });
  });
  page.on("requestfailed", (request) =>
    networkFailures.push(
      `${new URL(request.url()).pathname}: ${request.failure()?.errorText || "Request failed"}`,
    ),
  );
  const response = await page.goto(
    `${base}/contact?intent=consultation#enquiry`,
  );
  expect(response?.status()).toBe(200);
  await page
    .getByLabel("Full name", { exact: false })
    .fill("Website delivery test");
  await page.getByLabel("Email address", { exact: false }).fill(site.email);
  await page.getByLabel("Business name", { exact: false }).fill(site.brand);
  await page
    .getByLabel("Website or social media link", { exact: false })
    .fill(base);

  await page
    .getByLabel("Phone or WhatsApp number", { exact: false })
    .fill(`+${site.whatsappInternational}`);
  await page
    .getByLabel("Service of interest", { exact: false })
    .selectOption("Not sure yet");
  await page
    .getByLabel("Business goals or message", { exact: false })
    .fill(
      `Authorised Dinesh D Digital website delivery test (${new Date().toISOString()}). Please confirm that this test reached the business inbox. This is not a customer enquiry and no call has been booked.`,
    );
  // Honour the server's minimum completion time.
  await page.waitForTimeout(2800);
  const submitted = page.waitForResponse(
    (result) => result.url().endsWith("/api/enquiry"),
    { timeout: 60000 },
  );
  await page
    .getByRole("button", { name: "Request My Free Consultation" })
    .click();
  const result = await submitted;
  const body = await result.json();
  const accepted = result.ok() && body.accepted === true;
  if (accepted) {
    await expect(
      page.getByText("Thank you for getting in touch.", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
  } else if (body.formSubmitHandoff) {
    await expect(
      page.getByRole("form", { name: "FormSubmit verification" }),
    ).toBeVisible();
    await expect(page.locator("#fullName")).toHaveValue("Website delivery test");
    process.exitCode = 1;
  } else {
    await expect(
      page
        .locator(".enquiry-panel")
        .getByRole(body.deliveryUnconfirmed ? "status" : "alert"),
    ).toBeVisible();
    await expect(page.locator("#fullName")).toHaveValue(
      "Website delivery test",
    );
    await expect(page.locator("#email")).toHaveValue(site.email);
    await expect(
      page.getByRole("button", { name: "Request My Free Consultation" }),
    ).toBeEnabled();
    process.exitCode = 1;
  }
  const report = {
    testedAt: new Date().toISOString(),
    requestReference: result.request().postDataJSON()?.requestId,
    pageStatus: response?.status(),
    enquiryHttpStatus: result.status(),
    recipient: site.email,
    provider: body.provider || "unconfirmed",
    providerEmailId: accepted ? body.emailId : undefined,
    providerHttpStatus: accepted ? body.providerHttpStatus : undefined,
    providerAcceptanceConfirmed: accepted,
    deliveryUnconfirmed: body.deliveryUnconfirmed === true,
    browserVerificationNeeded: body.formSubmitHandoff === true,
    inboxDeliveryConfirmed: false,
    feedback: body.message,
    browserErrors,
    consoleErrors,
    httpErrors,
    networkFailures,
  };
  fs.mkdirSync("test-results", { recursive: true });
  fs.writeFileSync(
    "test-results/live-form-report.json",
    JSON.stringify(report, null, 2),
  );
  await page.screenshot({
    path: "test-results/live-form-result.png",
    fullPage: true,
  });
  console.log(JSON.stringify(report, null, 2));
  console.log(
    "Inbox receipt must be checked separately in the business email account.",
  );
  expect(browserErrors).toEqual([]);
} finally {
  await browser.close();
}
