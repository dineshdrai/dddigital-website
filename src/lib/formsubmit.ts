import type { Enquiry } from "./enquiry-schema";
import { site } from "./site";

export const formSubmitEndpoint = `https://formsubmit.co/${encodeURIComponent(site.email).replace("%40", "@")}`;

export function enquiryType(data: Enquiry) {
  return data.intent === "consultation"
    ? "Free consultation request"
    : "Business enquiry";
}

export function formSubmitFields(data: Enquiry, formUrl: string) {
  const type = enquiryType(data);
  return {
    name: data.fullName,
    email: data.email,
    business_name: data.businessName || "Not provided",
    website_or_social_link: data.website || "Not provided",
    phone_whatsapp: data.phone || "Not provided",
    service_of_interest: data.service,
    message: data.message,
    reference: data.requestId,
    request_type: type,
    _subject: `New ${type.toLowerCase()} — ${site.brand}`,
    _replyto: data.email,
    _template: "table",
    _url: formUrl,
  };
}
