import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { enquirySchema, validationErrors } from "@/lib/enquiry-schema";
import {
  botProtectionConfigured,
  deliveryConfigured,
  EmailDeliveryError,
  sendEnquiry,
} from "@/lib/email";
import { rateLimited } from "@/lib/rate-limit";
import { site } from "@/lib/site";
export const runtime = "nodejs";
const fail = (message: string, status: number, extra = {}) =>
  NextResponse.json(
    { message, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  // Next.js can normalise a loopback URL to localhost; the Host header retains
  // the browser destination. Browsers cannot override Host in a cross-origin form.
  const host = request.headers.get("host");
  const localOrigin = host
    ? `${requestUrl.protocol}//${host}`
    : requestUrl.origin;
  const allowedOrigins = [
    localOrigin,
    ...(site.url ? [new URL(site.url).origin] : []),
  ];
  if (!origin || !allowedOrigins.includes(origin))
    return fail("Please submit the form from this website.", 403);
  if (!request.headers.get("content-type")?.includes("application/json"))
    return fail("Please use the website enquiry form.", 415);
  if (Number(request.headers.get("content-length") || 0) > 24000)
    return fail("Your message is too large. Please shorten it.", 413);
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = createHash("sha256").update(ip).digest("hex");
  if (rateLimited(key))
    return fail(
      "Too many attempts. Please wait a little before trying again, or contact me directly.",
      429,
    );
  let data: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 24000)
      return fail("Your message is too large. Please shorten it.", 413);
    data = JSON.parse(raw);
  } catch {
    return fail("The request could not be read. Please try again.", 400);
  }
  const parsed = enquirySchema.safeParse(data);
  if (!parsed.success)
    return fail("Please review the highlighted fields.", 422, {
      errors: validationErrors(parsed.error),
    });
  const elapsed = Date.now() - parsed.data.startedAt;
  if (elapsed < 2500 || elapsed > 24 * 60 * 60 * 1000)
    return fail(
      "Please take a moment and try again. If this page has been open for a day, refresh it first.",
      422,
    );
  if (!deliveryConfigured())
    return fail(
      "The online form is not connected yet. Please email or WhatsApp me directly; your request has not been sent.",
      503,
    );
  try {
    if (botProtectionConfigured()) {
      if (!parsed.data.turnstileToken)
        return fail("Please complete the spam protection check.", 422);
      const check = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          signal: AbortSignal.timeout(10000),
          body: new URLSearchParams({
            secret: process.env.TURNSTILE_SECRET_KEY!,
            response: parsed.data.turnstileToken,
          }),
        },
      );
      const result = await check.json();
      if (!check.ok || result.success !== true)
        return fail(
          "Spam protection could not be verified. Please try the check again.",
          422,
        );
    }
    const delivery = await sendEnquiry(
      parsed.data,
      fetch,
      `${site.url || localOrigin}/contact`,
    );
    return NextResponse.json(
      {
        accepted: true,
        provider: delivery.provider,
        emailId: delivery.id,
        providerHttpStatus: delivery.httpStatus,
        message:
          parsed.data.intent === "consultation"
            ? "Your consultation request has been accepted. I’ll follow up by email to arrange a suitable time. A call has not yet been booked."
            : "Your enquiry has been accepted. I’ll follow up by email to discuss your business.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof EmailDeliveryError) {
      // Status/reason only: never log provider bodies, enquiry fields or tokens.
      console.error("Enquiry delivery failed", {
        provider: error.provider,
        reason: error.reason,
        httpStatus: error.httpStatus ?? null,
      });
      if (error.reason === "activation-required")
        return fail(
          "The form is awaiting email activation by the business owner. Please email or WhatsApp me for now. Your details are still here.",
          503,
        );
      if (error.provider === "formsubmit" && error.httpStatus === 403) {
        return NextResponse.json(
          {
            accepted: false,
            formSubmitHandoff: true,
            message:
              "Continue in FormSubmit to send your request and complete any verification it asks for. It opens in a new tab, so your details stay here.",
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      if (error.deliveryUnconfirmed)
        return fail(
          "Your request may already have reached me. I couldn’t confirm it with the email service. Your details are still here. Please wait before sending it again, or contact me directly by email or WhatsApp.",
          error.reason === "network" ? 504 : 502,
          { deliveryUnconfirmed: true },
        );
      return fail(
        "The email service is temporarily unavailable. Your details are still here. Please try again later, or contact me directly by email or WhatsApp.",
        502,
      );
    }
    // Never expose provider responses, credentials, or personal details to the client or logs.
    return fail(
      "I couldn’t confirm that your request was accepted. Your details are still here. Please try again, or contact me directly by email or WhatsApp.",
      502,
    );
  }
}
