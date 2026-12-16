import { createHash } from "node:crypto";
import type { Enquiry } from "./enquiry-schema";
import { site } from "./site";
import { readEmailConfiguration } from "./email-config";

export function deliveryConfigured() {
  return readEmailConfiguration().configured;
}
export function botProtectionConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
    process.env.TURNSTILE_SECRET_KEY,
  );
}
export class EmailDeliveryError extends Error {
  constructor(
    readonly reason:
      "provider-http" | "provider-response" | "network" | "activation-required",
    readonly httpStatus?: number,
    readonly provider: "formsubmit" | "resend" = "resend",
  ) {
    super(
      httpStatus
        ? `${provider} did not confirm acceptance (HTTP ${httpStatus}; ${reason}).`
        : `${provider} could not be reached before the request timed out.`,
    );
  }
}
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]!,
  );
}
export function renderEnquiryEmail(data: Enquiry, formUrl: string) {
  const requestType =
    data.intent === "consultation"
      ? "Free consultation request"
      : "Business enquiry";
  const details: [string, string][] = [
    ["Full name", data.fullName],
    ["Email address", data.email],
    ["Business name", data.businessName || "Not provided"],
    ["Website or social media link", data.website || "Not provided"],
    ["Phone or WhatsApp number", data.phone || "Not provided"],
    ["Service of interest", data.service],
    ["Project details / business goals", data.message],
    ["Request reference", data.requestId],
    ["Submitted from", formUrl],
  ];
  const subject = `New ${requestType.toLowerCase()} — ${site.brand}`;
  const text = [
    requestType,
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    "Reply to this email to respond to the visitor. This request does not reserve a consultation time.",
  ].join("\n\n");
  const rows = details
    .map(
      ([label, value]) =>
        `<tr><th scope="row" style="padding:12px;text-align:left;vertical-align:top;border-bottom:1px solid #e3e9e7;font-size:14px;width:32%">${escapeHtml(label)}</th><td style="padding:12px;border-bottom:1px solid #e3e9e7;white-space:pre-wrap;word-break:break-word;font-size:14px">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f8faf9;color:#172936;font-family:Arial,sans-serif"><main style="max-width:680px;margin:auto;padding:24px"><p style="color:#126a5d;font-weight:bold">${escapeHtml(site.brand)}</p><h1 style="font-size:24px">${escapeHtml(requestType)}</h1><table style="width:100%;border-collapse:collapse;background:#ffffff">${rows}</table><p style="font-size:13px;line-height:1.6">Reply to this email to respond to the visitor. This request does not reserve a consultation time.</p></main></body></html>`;
  return { subject, text, html };
}

type Acceptance = {
  provider: "formsubmit" | "resend";
  id?: string;
  httpStatus: number;
};
// Coalesce concurrent identical requests. Only Resend offers the additional
// provider-side idempotency protection. Never automatically retry uncertain sends.
const deliveries = new Map<
  string,
  { expires: number; promise: Promise<Acceptance> }
>();
export async function sendEnquiry(
  data: Enquiry,
  fetcher: typeof fetch = fetch,
  formUrl = `${site.url || "http://127.0.0.1:3000"}/contact`,
) {
  const configuration = readEmailConfiguration();
  if (!configuration.configured)
    throw new Error("Email delivery is not configured.");
  const formatted = renderEnquiryEmail(data, formUrl);
  const body =
    configuration.provider === "resend"
      ? JSON.stringify({
          from: configuration.from,
          to: [configuration.recipient],
          reply_to: data.email,
          ...formatted,
        })
      : new URLSearchParams({
          name: data.fullName,
          email: data.email,
          business_name: data.businessName || "Not provided",
          website_or_social_link: data.website || "Not provided",
          phone_whatsapp: data.phone || "Not provided",
          service_of_interest: data.service,
          message: data.message,
          reference: data.requestId,
          request_type:
            data.intent === "consultation"
              ? "Free consultation request"
              : "Business enquiry",
          _subject: formatted.subject,
          _replyto: data.email,
          _template: "table",
          _captcha: "false",
          _url: formUrl,
        }).toString();
  const fingerprint = createHash("sha256")
    .update(configuration.provider)
    .update(body)
    .digest("hex");
  const idempotencyKey = `enquiry/${data.requestId}/${fingerprint.slice(0, 32)}`;
  for (const [key, entry] of deliveries)
    if (entry.expires <= Date.now()) deliveries.delete(key);
  const existing = deliveries.get(fingerprint);
  if (existing) return existing.promise;
  if (deliveries.size >= 1000) throw new Error("Please try again later.");
  const promise = (async () => {
    let response: Response;
    try {
      const headers: Record<string, string> = {
        "Content-Type":
          configuration.provider === "resend"
            ? "application/json"
            : "application/x-www-form-urlencoded",
        Accept:
          configuration.provider === "resend"
            ? "application/json"
            : "text/html",
        Referer: formUrl,
      };
      if (configuration.provider === "resend") {
        headers.Authorization = `Bearer ${configuration.apiKey}`;
        headers["Idempotency-Key"] = idempotencyKey;
      }
      response = await fetcher(
        configuration.provider === "resend"
          ? "https://api.resend.com/emails"
          : configuration.endpoint,
        {
          method: "POST",
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(
            configuration.provider === "formsubmit" ? 40000 : 15000,
          ),
          headers,
          body,
        },
      );
    } catch {
      throw new EmailDeliveryError(
        "network",
        undefined,
        configuration.provider,
      );
    }
    if (!response.ok)
      throw new EmailDeliveryError(
        "provider-http",
        response.status,
        configuration.provider,
      );
    if (configuration.provider === "formsubmit") {
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        const acknowledgement = await response.text();
        if (
          /this form needs activation|activate your form|activation email/i.test(
            acknowledgement,
          )
        )
          throw new EmailDeliveryError(
            "activation-required",
            response.status,
            configuration.provider,
          );
        // The standard endpoint returns an HTML acknowledgement. A generic
        // HTTP 200, CAPTCHA, maintenance page or quoted success text is not enough.
        if (
          !/<h1\b[^>]*>\s*Thanks!\s*<\/h1>/i.test(acknowledgement) ||
          !/<p\b[^>]*>\s*The form was submitted successfully\. Return to original site:/i.test(
            acknowledgement,
          )
        )
          throw new EmailDeliveryError(
            "provider-response",
            response.status,
            configuration.provider,
          );
        return { provider: "formsubmit" as const, httpStatus: response.status };
      }
      const result: unknown = await response.json().catch(() => null);
      if (!result || typeof result !== "object")
        throw new EmailDeliveryError(
          "provider-response",
          response.status,
          configuration.provider,
        );
      const acknowledgement = result as {
        success?: unknown;
        message?: unknown;
        errors?: unknown;
      };
      if (
        typeof acknowledgement.message === "string" &&
        /activat/i.test(acknowledgement.message)
      )
        throw new EmailDeliveryError(
          "activation-required",
          response.status,
          configuration.provider,
        );
      if (
        (acknowledgement.success !== "true" &&
          acknowledgement.success !== true) ||
        acknowledgement.errors !== undefined
      )
        throw new EmailDeliveryError(
          "provider-response",
          response.status,
          configuration.provider,
        );
      return { provider: "formsubmit" as const, httpStatus: response.status };
    }
    const result: unknown = await response.json().catch(() => null);
    if (
      !result ||
      typeof result !== "object" ||
      !("id" in result) ||
      typeof result.id !== "string" ||
      !result.id.trim() ||
      ("error" in result && result.error) ||
      ("errors" in result && result.errors)
    )
      throw new EmailDeliveryError("provider-response", response.status);
    return {
      provider: "resend" as const,
      id: result.id,
      httpStatus: response.status,
    };
  })();
  deliveries.set(fingerprint, {
    expires: Date.now() + 10 * 60 * 1000,
    promise,
  });
  try {
    return await promise;
  } catch (error) {
    deliveries.delete(fingerprint);
    throw error;
  }
}
