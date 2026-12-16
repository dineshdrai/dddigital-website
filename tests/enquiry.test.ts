import { test } from "node:test";
import assert from "node:assert/strict";
import { readEmailConfiguration } from "../src/lib/email-config";
import {
  enquirySchema,
  enquiryResponseSchema,
} from "../src/lib/enquiry-schema";
import { POST } from "../src/app/api/enquiry/route";

const payload = {
  fullName: "Test Business Owner",
  email: "owner@example.com",
  service: "Meta Ads",
  message: "I need a practical marketing plan for my business.",
  intent: "consultation",
  companyFax: "",
  startedAt: Date.now() - 10000,
  requestId: "a83fa12a-9fea-44a7-bd3a-f36b656e85a4",
};

process.env.EMAIL_PROVIDER = "resend";
process.env.RESEND_API_KEY = "re_unit_test_not_a_real_key";
process.env.EMAIL_FROM = "Website <sender@example.com>";
test("Resend requires private credentials and an authorised sender format", () => {
  for (const environment of [
    {},
    { RESEND_API_KEY: "", EMAIL_FROM: "" },
    {
      RESEND_API_KEY: "secret-invalid-value",
      EMAIL_FROM: "sender@example.com",
    },
    {
      RESEND_API_KEY: "re_unit_test_not_a_real_key",
      EMAIL_FROM: "not an email",
    },
    {
      RESEND_API_KEY: "re_unit_test_not_a_real_key",
      EMAIL_FROM: "sender@example.com\nBcc: another@example.com",
    },
    {
      EMAIL_PROVIDER: "formsubmit",
      FORMSPREE_ENDPOINT: "https://formspree.io/f/unitformid",
    },
  ]) {
    const result = readEmailConfiguration({
      ...environment,
      EMAIL_PROVIDER: "resend",
    });
    assert.equal(result.configured, false);
    assert.ok(!JSON.stringify(result).includes("secret-invalid-value"));
  }
  assert.deepEqual(
    readEmailConfiguration({
      EMAIL_PROVIDER: "resend",
      RESEND_API_KEY: " re_unit_test_not_a_real_key ",
      EMAIL_FROM: " Website <sender@example.com> ",
    }),
    {
      configured: true,
      provider: "resend",
      apiKey: "re_unit_test_not_a_real_key",
      from: "Website <sender@example.com>",
      recipient: "dddigital09@gmail.com",
    },
  );
});

test("optional details default safely and phone numbers are validated when supplied", () => {
  const defaults = enquirySchema.parse(payload);
  assert.equal(defaults.phone, "");
  assert.equal(defaults.businessName, "");
  assert.equal(defaults.website, "");
  for (const phone of ["9704831121", "+977 9704831121", "(01) 555-1234", ""])
    assert.equal(enquirySchema.safeParse({ ...payload, phone }).success, true);
  for (const phone of ["call me", "123", "+1234567890123456", "977+9704831121"])
    assert.equal(enquirySchema.safeParse({ ...payload, phone }).success, false);
});

test("response contract rejects malformed feedback and only recognises an explicit boolean acceptance", () => {
  for (const response of [
    null,
    "<html>Server unavailable</html>",
    {},
    { accepted: "true", message: "Sent" },
    { accepted: true, message: "" },
    { message: "Review fields", errors: { email: { invalid: true } } },
  ])
    assert.equal(enquiryResponseSchema.safeParse(response).success, false);
  assert.equal(
    enquiryResponseSchema.parse({
      accepted: true,
      message: "The request was accepted.",
    }).accepted,
    true,
  );
  assert.equal(
    enquiryResponseSchema.parse({ message: "Please try again." }).accepted,
    undefined,
  );
});

test("server rejects missing or failed spam verification before attempting email delivery", async () => {
  const names = [
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    "TURNSTILE_SECRET_KEY",
  ] as const;
  const previous = names.map((name) => process.env[name]);
  const oldFetch = global.fetch;
  let sendCalls = 0;
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "test-site";
  process.env.TURNSTILE_SECRET_KEY = "test-secret";
  global.fetch = async (input) => {
    if (String(input).includes("siteverify"))
      return Response.json({ success: false });
    sendCalls++;
    return Response.json({ id: "must-not-send" });
  };
  const request = (token?: string) =>
    new Request("http://localhost:3000/api/enquiry", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
        "x-forwarded-for": "spam-verification-test",
      },
      body: JSON.stringify({ ...payload, turnstileToken: token }),
    });
  try {
    assert.equal((await POST(request())).status, 422);
    assert.equal((await POST(request("invalid-token"))).status, 422);
    assert.equal(sendCalls, 0);
  } finally {
    global.fetch = oldFetch;
    names.forEach((name, index) => {
      if (previous[index] === undefined) delete process.env[name];
      else process.env[name] = previous[index];
    });
  }
});

test("FormSubmit needs only the business recipient, while Resend remains optional", () => {
  assert.deepEqual(readEmailConfiguration({}), {
    configured: true,
    provider: "formsubmit",
    recipient: "dddigital09@gmail.com",
    endpoint: "https://formsubmit.co/dddigital09@gmail.com",
  });
  assert.equal(
    readEmailConfiguration({ EMAIL_PROVIDER: "resend" }).configured,
    false,
  );
  assert.equal(
    readEmailConfiguration({ EMAIL_PROVIDER: "unknown" }).configured,
    false,
  );
});
