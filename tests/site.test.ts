import { test } from "node:test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { enquirySchema } from "../src/lib/enquiry-schema";
import {
  getAllPosts,
  getPost,
  getPostSummaries,
  getPublishedPosts,
} from "../src/lib/posts";
import {
  EmailDeliveryError,
  renderEnquiryEmail,
  sendEnquiry,
} from "../src/lib/email";
import { rateLimited } from "../src/lib/rate-limit";
import { POST } from "../src/app/api/enquiry/route";
process.env.EMAIL_PROVIDER = "resend";
process.env.RESEND_API_KEY = "re_unit_test_not_a_real_key";
process.env.EMAIL_FROM = "Website <sender@example.com>";
const payload = {
  fullName: "Test Business Owner",
  email: "owner@example.com",
  businessName: "Example business",
  website: "https://example.com",
  phone: "",
  service: "Meta Ads",
  message: "I would like help planning my business marketing.",
  intent: "consultation",
  companyFax: "",
  startedAt: Date.now() - 10000,
  requestId: "8ea4c730-8732-4535-ac69-bb80c596e5e7",
};
test("shared validation rejects unsafe links, missing fields, and spam", () => {
  assert.equal(enquirySchema.safeParse(payload).success, true);
  for (const change of [
    { email: "nope" },
    { fullName: " " },
    { message: "short" },
    { service: "made up" },
    { website: "javascript:alert(1)" },
    { companyFax: "spam" },
    { message: "x".repeat(5001) },
  ])
    assert.equal(
      enquirySchema.safeParse({ ...payload, ...change }).success,
      false,
    );
});
test("starter articles are valid, readable drafts and never publicly exposed", () => {
  const posts = getAllPosts();
  assert.equal(posts.length, 3);
  for (const post of posts) {
    assert.ok(post.content.length > 1500);
    assert.ok(post.readingTime >= 2);
    assert.equal(post.published, false);
    assert.equal(getPost(post.slug), undefined);
    assert.ok(getPost(post.slug, true));
  }
  assert.deepEqual(getPublishedPosts(), []);
  assert.deepEqual(getPostSummaries(), []);
  assert.equal(getPost("../../.env"), undefined);
});
test("basic rate limit expires and rejects repeated attempts", () => {
  for (let i = 0; i < 5; i++)
    assert.equal(rateLimited("unit-test", 100), false);
  assert.equal(rateLimited("unit-test", 100), true);
  assert.equal(rateLimited("unit-test", 600101), false);
});
test("formatted consultation emails include every field and escape visitor HTML", () => {
  const data = enquirySchema.parse({
    ...payload,
    fullName: '<svg onload="bad()">',
    businessName: "Business & Co",
    phone: "+977 9704831121",
    message: "Please plan a campaign.\nBudget & goals <script>bad()</script>",
  });
  const email = renderEnquiryEmail(data, "http://localhost:3000/contact");
  assert.match(email.subject, /free consultation request/);
  for (const value of [
    data.email,
    data.phone,
    data.website,
    data.service,
    data.requestId,
  ]) {
    assert.ok(email.html.includes(value));
    assert.ok(email.text.includes(value));
  }
  assert.ok(email.text.includes(data.message));
  assert.ok(!email.html.includes("<svg"));
  assert.ok(!email.html.includes("<script>"));
  assert.match(email.html, /&lt;script&gt;/);
  assert.match(email.html, /Business &amp; Co/);
});
test("Resend receives the fixed recipient, authorised sender, visitor reply-to and formatted details", async () => {
  let sentUrl = "";
  let sent: RequestInit | undefined;
  const data = enquirySchema.parse({
    ...payload,
    phone: "+977 9704831121",
    requestId: randomUUID(),
  });
  const result = await sendEnquiry(data, async (url, init) => {
    sentUrl = String(url);
    sent = init;
    return Response.json({ id: "11111111-2222-4333-8444-555555555555" });
  });
  assert.equal(sentUrl, "https://api.resend.com/emails");
  assert.equal(sent?.method, "POST");
  assert.equal(sent?.redirect, "error");
  const body = JSON.parse(sent?.body as string);
  assert.deepEqual(body.to, ["dddigital09@gmail.com"]);
  assert.equal(body.from, "Website <sender@example.com>");
  assert.equal(body.reply_to, payload.email);
  assert.match(body.text, /Phone or WhatsApp number: \+977 9704831121/);
  assert.match(body.text, /Business name: Example business/);
  assert.ok(body.text.includes(payload.message));
  assert.match(body.html, /<table/);
  assert.ok(!String(sent?.body).includes(process.env.RESEND_API_KEY!));
  assert.equal(
    new Headers(sent?.headers).get("Authorization"),
    `Bearer ${process.env.RESEND_API_KEY}`,
  );
  assert.equal(result.id, "11111111-2222-4333-8444-555555555555");
  assert.equal(result.httpStatus, 200);
});
test("concurrent duplicates send once and retries retain the same Resend idempotency key", async () => {
  const data = enquirySchema.parse({ ...payload, requestId: randomUUID() });
  let calls = 0;
  const keys: (string | null)[] = [];
  const fetcher: typeof fetch = async (_url, init) => {
    calls++;
    keys.push(new Headers(init?.headers).get("Idempotency-Key"));
    if (calls === 1) throw new Error("Uncertain network response");
    return Response.json({ id: "accepted-duplicate-test" });
  };
  await assert.rejects(sendEnquiry(data, fetcher), EmailDeliveryError);
  await Promise.all([sendEnquiry(data, fetcher), sendEnquiry(data, fetcher)]);
  await sendEnquiry(data, fetcher);
  assert.equal(calls, 2);
  assert.equal(keys[0], keys[1]);
  assert.ok(keys[0]!.length < 256);
  await sendEnquiry(
    { ...data, message: "Changed project details for this consultation." },
    fetcher,
  );
  assert.equal(calls, 3);
  assert.notEqual(keys[1], keys[2]);
});
test("Resend HTTP failures and unconfirmed responses never count as acceptance", async () => {
  const data = enquirySchema.parse({ ...payload, requestId: randomUUID() });
  for (const response of [
    () => Response.json({ message: "Invalid sender" }, { status: 403 }),
    () => Response.json({ message: "Rate limited" }, { status: 429 }),
    () => Response.json({}),
    () => Response.json({ id: "" }),
    () => Response.json({ id: true }),
    () => Response.json({ id: "accepted", error: "Provider error" }),
    () => new Response("<html>Service unavailable</html>"),
    () => Response.json({ success: "true" }),
  ])
    await assert.rejects(
      sendEnquiry(data, async () => response()),
      EmailDeliveryError,
    );
});
test("diagnostics keep HTTP status without logging provider bodies or network secrets", async () => {
  const data = enquirySchema.parse({ ...payload, requestId: randomUUID() });
  await assert.rejects(
    sendEnquiry(
      data,
      async () => new Response("private provider details", { status: 401 }),
    ),
    (error: unknown) => {
      assert.ok(error instanceof EmailDeliveryError);
      assert.equal(error.httpStatus, 401);
      assert.ok(!error.message.includes("private provider details"));
      return true;
    },
  );
  await assert.rejects(
    sendEnquiry(data, async () => {
      throw new Error("secret connection data");
    }),
    (error: unknown) => {
      assert.ok(error instanceof EmailDeliveryError);
      assert.equal(error.reason, "network");
      assert.ok(!error.message.includes("secret connection data"));
      return true;
    },
  );
});
function request(
  body: unknown,
  origin = "http://localhost:3000",
  contentType = "application/json",
) {
  return new Request("http://localhost:3000/api/enquiry", {
    method: "POST",
    headers: {
      origin,
      "content-type": contentType,
      "x-forwarded-for": randomUUID(),
    },
    body: JSON.stringify(body),
  });
}
test("the Next.js route checks origin, content type, required fields, honeypot and completion timing", async () => {
  assert.equal(
    (await POST(request(payload, "https://unrelated.example"))).status,
    403,
  );
  assert.equal(
    (await POST(request(payload, "http://localhost:3000", "text/plain")))
      .status,
    415,
  );
  for (const change of [
    { email: "bad" },
    { fullName: "" },
    { message: "short" },
    { service: "invalid" },
    { companyFax: "spam" },
    { startedAt: Date.now() },
  ])
    assert.equal((await POST(request({ ...payload, ...change }))).status, 422);
});
test("the route only confirms acceptance after Resend accepts, and cannot be redirected by client email fields", async () => {
  const oldFetch = global.fetch,
    oldBot = process.env.TURNSTILE_SECRET_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
  try {
    global.fetch = async (_url, init) => {
      const body = JSON.parse(init?.body as string);
      assert.deepEqual(body.to, ["dddigital09@gmail.com"]);
      assert.equal(body.from, "Website <sender@example.com>");
      return Response.json({ id: "route-accepted-id" });
    };
    const response = await POST(
      request({
        ...payload,
        requestId: randomUUID(),
        to: "attacker@example.com",
        from: "fake@example.com",
      }),
    );
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.accepted, true);
    assert.equal(body.emailId, "route-accepted-id");
    assert.equal(body.provider, "resend");
    assert.equal(body.providerHttpStatus, 200);
    assert.ok(!JSON.stringify(body).includes(process.env.RESEND_API_KEY!));
    for (const failure of [
      () => Response.json({}, { status: 403 }),
      () => Response.json({}),
      () => {
        throw new Error("Timeout");
      },
    ]) {
      global.fetch = async () => failure();
      const failed = await POST(
        request({ ...payload, requestId: randomUUID() }),
      );
      assert.equal(failed.status, 502);
      assert.equal((await failed.json()).accepted, undefined);
    }
  } finally {
    global.fetch = oldFetch;
    if (oldBot === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = oldBot;
  }
});
test("missing Resend credentials return an honest 503 before sending", async () => {
  const oldKey = process.env.RESEND_API_KEY,
    oldFetch = global.fetch;
  delete process.env.RESEND_API_KEY;
  let outbound = 0;
  global.fetch = async () => {
    outbound++;
    return Response.json({ id: "must-not-send" });
  };
  try {
    const response = await POST(
      request({ ...payload, requestId: randomUUID() }),
    );
    assert.equal(response.status, 503);
    assert.equal((await response.json()).accepted, undefined);
    assert.equal(outbound, 0);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = oldKey;
  }
});
test("same-origin checks support the actual loopback Host when Next normalises its URL", async () => {
  const response = await POST(
    new Request("http://localhost:3000/api/enquiry", {
      method: "POST",
      headers: {
        origin: "http://127.0.0.1:3000",
        host: "127.0.0.1:3000",
        "content-type": "application/json",
        "x-forwarded-for": "loopback-test",
      },
      body: JSON.stringify({ email: "invalid" }),
    }),
  );
  assert.equal(response.status, 422);
});

test("FormSubmit sends every field without a key and requires explicit acceptance", async () => {
  const previous = process.env.EMAIL_PROVIDER;
  process.env.EMAIL_PROVIDER = "formsubmit";
  const data = enquirySchema.parse({
    ...payload,
    phone: "+977 9704831121",
    requestId: randomUUID(),
  });
  try {
    const result = await sendEnquiry(data, async (url, init) => {
      assert.equal(String(url), "https://formsubmit.co/dddigital09@gmail.com");
      const body = Object.fromEntries(
        new URLSearchParams(init?.body as string),
      );
      assert.equal(body.name, payload.fullName);
      assert.equal(body.email, payload.email);
      assert.equal(body.phone_whatsapp, data.phone);
      assert.equal(body.business_name, payload.businessName);
      assert.equal(body.website_or_social_link, payload.website);
      assert.equal(body.service_of_interest, payload.service);
      assert.equal(body.message, payload.message);
      assert.equal(body._replyto, payload.email);
      assert.equal(body._url, "http://127.0.0.1:3000/contact");
      assert.equal(body._template, "table");
      assert.equal(new Headers(init?.headers).get("Authorization"), null);
      assert.equal(
        new Headers(init?.headers).get("Content-Type"),
        "application/x-www-form-urlencoded",
      );
      assert.equal(new Headers(init?.headers).get("Accept"), "text/html");
      assert.equal(init?.redirect, "error");
      return new Response(
        "<html><h1>Thanks!</h1><p>The form was submitted successfully. Return to original site: <a href='http://127.0.0.1:3000/contact'>Contact</a></p></html>",
        { headers: { "Content-Type": "text/html" } },
      );
    });
    assert.equal(result.provider, "formsubmit");
    assert.equal(result.id, undefined);
    for (const html of [
      "<h1>Thanks!</h1>",
      "The form was submitted successfully.",
      "<h1>Please complete the CAPTCHA</h1>",
      "<html>Service temporarily unavailable</html>",
      "<p>The form was submitted successfully. Return to original site:</p>",
    ])
      await assert.rejects(
        sendEnquiry(
          { ...data, requestId: randomUUID() },
          async () =>
            new Response(html, { headers: { "Content-Type": "text/html" } }),
        ),
        EmailDeliveryError,
      );
    await assert.rejects(
      sendEnquiry(
        { ...data, requestId: randomUUID() },
        async () =>
          new Response(
            "<h1>This form needs Activation</h1><p>Check your activation email</p>",
            { headers: { "Content-Type": "text/html" } },
          ),
      ),
      (error: unknown) =>
        error instanceof EmailDeliveryError &&
        error.reason === "activation-required",
    );
    for (const response of [
      { success: "false" },
      { success: false },
      { success: "yes" },
      {},
    ])
      await assert.rejects(
        sendEnquiry({ ...data, requestId: randomUUID() }, async () =>
          Response.json(response),
        ),
        EmailDeliveryError,
      );
    await assert.rejects(
      sendEnquiry({ ...data, requestId: randomUUID() }, async () =>
        Response.json({
          success: "false",
          message: "This form needs Activation",
        }),
      ),
      (error: unknown) => {
        assert.ok(error instanceof EmailDeliveryError);
        assert.equal(error.reason, "activation-required");
        return true;
      },
    );
  } finally {
    if (previous === undefined) delete process.env.EMAIL_PROVIDER;
    else process.env.EMAIL_PROVIDER = previous;
  }
});
test("FormSubmit activation returns 503 and never an accepted response", async () => {
  const previous = process.env.EMAIL_PROVIDER,
    oldFetch = global.fetch;
  process.env.EMAIL_PROVIDER = "formsubmit";
  global.fetch = async () =>
    Response.json({ success: "false", message: "This form needs Activation" });
  try {
    const result = await POST(request({ ...payload, requestId: randomUUID() }));
    assert.equal(result.status, 503);
    const body = await result.json();
    assert.equal(body.accepted, undefined);
    assert.match(body.message, /awaiting email activation/);
  } finally {
    global.fetch = oldFetch;
    if (previous === undefined) delete process.env.EMAIL_PROVIDER;
    else process.env.EMAIL_PROVIDER = previous;
  }
});

test("uncertain FormSubmit responses preserve the request and suppress immediate duplicates", async () => {
  const previous = process.env.EMAIL_PROVIDER;
  const oldFetch = global.fetch;
  process.env.EMAIL_PROVIDER = "formsubmit";
  try {
    for (const error of ["timeout", "server error"]) {
      let sends = 0;
      global.fetch = async () => {
        sends++;
        if (error === "timeout")
          throw new DOMException("Timed out", "TimeoutError");
        return new Response("Provider error", { status: 500 });
      };
      const data = { ...payload, requestId: randomUUID() };
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await POST(request(data));
        assert.equal(response.status, error === "timeout" ? 504 : 502);
        const body = await response.json();
        assert.equal(body.accepted, undefined);
        assert.equal(body.deliveryUnconfirmed, true);
        assert.match(body.message, /may already have reached me/);
      }
      assert.equal(sends, 1);
    }
  } finally {
    global.fetch = oldFetch;
    if (previous === undefined) delete process.env.EMAIL_PROVIDER;
    else process.env.EMAIL_PROVIDER = previous;
  }
});

test("a FormSubmit 403 offers browser verification without confirming delivery", async () => {
  const previous = process.env.EMAIL_PROVIDER;
  const oldFetch = global.fetch;
  process.env.EMAIL_PROVIDER = "formsubmit";
  global.fetch = async () => new Response("Forbidden", { status: 403 });
  try {
    const result = await POST(request({ ...payload, requestId: randomUUID() }));
    const body = await result.json();
    assert.equal(result.status, 200);
    assert.equal(body.accepted, false);
    assert.equal(body.formSubmitHandoff, true);
    assert.match(body.message, /new tab/);
  } finally {
    global.fetch = oldFetch;
    if (previous === undefined) delete process.env.EMAIL_PROVIDER;
    else process.env.EMAIL_PROVIDER = previous;
  }
});
