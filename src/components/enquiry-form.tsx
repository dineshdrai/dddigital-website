"use client";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  enquirySchema,
  enquiryResponseSchema,
  serviceOptions,
  validationErrors,
  type FieldErrors,
} from "@/lib/enquiry-schema";
import { formSubmitEndpoint, formSubmitFields } from "@/lib/formsubmit";
import { site, whatsappHref } from "@/lib/site";
const submissionFailure =
  "I couldn’t confirm delivery. Your request may already have reached me, and your details are still here. Please wait before sending it again, or contact me directly.";
class SubmissionError extends Error {
  constructor(
    message: string,
    readonly deliveryUnconfirmed = false,
  ) {
    super(message);
  }
}
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
export function EnquiryForm({
  available,
  consultation,
  turnstileSiteKey,
}: {
  available: boolean;
  consultation: boolean;
  turnstileSiteKey?: string;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<
    | { type: "error" | "success" | "unconfirmed"; message: string }
    | {
        type: "verification";
        message: string;
        fields: ReturnType<typeof formSubmitFields>;
        opened: boolean;
      }
    | null
  >(null);
  const [token, setToken] = useState("");
  const tokenBox = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const statusRef = useRef<HTMLDivElement>(null);
  const requestId = useRef("");
  const startedAt = useRef(0);
  const locked = useRef(false);
  const handoffOpened = useRef(false);
  useEffect(() => {
    requestId.current = crypto.randomUUID();
    startedAt.current = Date.now();
    return () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, []);
  function mountTurnstile() {
    if (tokenBox.current && window.turnstile && !widgetId.current)
      widgetId.current = window.turnstile.render(tokenBox.current, {
        sitekey: turnstileSiteKey,
        size: "compact",
        theme: "light",
        callback: (value: string) => setToken(value),
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      locked.current ||
      !available ||
      status?.type === "success" ||
      status?.type === "verification"
    )
      return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const parsed = enquirySchema.safeParse({
      ...values,
      intent: consultation ? "consultation" : "enquiry",
      requestId: requestId.current,
      startedAt: startedAt.current,
      turnstileToken: token,
    });
    if (!parsed.success) {
      setStatus(null);
      const nextErrors = validationErrors(parsed.error);
      setErrors(nextErrors);
      const first = Object.keys(nextErrors)[0];
      // Focus after React commits the error description for assistive technology.
      setTimeout(
        () => (form.elements.namedItem(first) as HTMLElement)?.focus(),
        0,
      );
      return;
    }
    if (turnstileSiteKey && !token) {
      setStatus({
        type: "error",
        message: "Please complete the spam protection check, then try again.",
      });
      setTimeout(() => statusRef.current?.focus(), 0);
      return;
    }
    locked.current = true;
    setBusy(true);
    setErrors({});
    setStatus(null);
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        // Allow both server-side spam verification and email sending to finish.
        signal: AbortSignal.timeout(55000),
      });
      const parsedResponse = enquiryResponseSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (!parsedResponse.success)
        throw new SubmissionError(submissionFailure, true);
      const result = parsedResponse.data;
      if (
        response.ok &&
        result.accepted === false &&
        result.formSubmitHandoff
      ) {
        handoffOpened.current = false;
        setStatus({
          type: "verification",
          message: result.message,
          fields: formSubmitFields(
            parsed.data,
            `${site.url || window.location.origin}/contact`,
          ),
          opened: false,
        });
        if (widgetId.current) {
          window.turnstile?.reset(widgetId.current);
          setToken("");
        }
        return;
      }
      if (!response.ok || result.accepted !== true) {
        setErrors(
          Object.fromEntries(
            Object.entries(result.errors || {}).filter(
              ([key]) => key in parsed.data,
            ),
          ),
        );
        throw new SubmissionError(result.message, result.deliveryUnconfirmed);
      }
      setStatus({ type: "success", message: result.message });
    } catch (error) {
      setStatus({
        type:
          error instanceof SubmissionError && !error.deliveryUnconfirmed
            ? "error"
            : "unconfirmed",
        message:
          error instanceof SubmissionError ? error.message : submissionFailure,
      });
      if (widgetId.current) {
        window.turnstile?.reset(widgetId.current);
        setToken("");
      }
    } finally {
      locked.current = false;
      setBusy(false);
      setTimeout(() => statusRef.current?.focus(), 0);
    }
  }
  const feedback = (name: keyof FieldErrors) => ({
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: keyof FieldErrors) =>
    errors[name] ? (
      <span id={`${name}-error`} className="field-error">
        {errors[name]}
      </span>
    ) : null;
  return (
    <div id="enquiry" className="enquiry-panel">
      <h2>
        {consultation
          ? "Request your free consultation"
          : "Tell me about your business"}
      </h2>
      <p>
        {consultation
          ? "Share a few details below. I’ll follow up by email to arrange a suitable time for our call."
          : "Share your main marketing challenge and what you want to achieve. I’ll help you find a useful next step."}
      </p>
      {!available && (
        <div className="form-status" role="status">
          <strong>The online form isn’t connected yet.</strong>Your request
          cannot be sent here at the moment. Please{" "}
          <a href={`mailto:${site.email}`}>email {site.email}</a> or{" "}
          <a href={whatsappHref}>message me on WhatsApp</a> to{" "}
          {consultation ? "arrange your free consultation" : "get in touch"}.
        </div>
      )}
      {status && (
        <div
          ref={statusRef}
          tabIndex={-1}
          role={status.type === "error" ? "alert" : "status"}
          className={`form-status ${status.type}`}
        >
          <strong>
            {status.type === "success"
              ? "Thank you for getting in touch."
              : status.type === "unconfirmed"
                ? "Delivery confirmation is pending."
                : status.type === "verification"
                  ? "Finish your request in FormSubmit."
                  : "Your request needs attention."}
          </strong>
          <p>{status.message}</p>
          {status.type === "verification" && (
            <form
              action={formSubmitEndpoint}
              method="post"
              target="_blank"
              rel="noopener"
              aria-label="FormSubmit verification"
              onSubmit={(event) => {
                if (handoffOpened.current) {
                  event.preventDefault();
                  return;
                }
                handoffOpened.current = true;
                setStatus({
                  ...status,
                  opened: true,
                  message:
                    "Check the FormSubmit tab for confirmation and complete any verification it asks for.",
                });
              }}
            >
              {Object.entries(status.fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <button
                type="submit"
                className="button button-primary"
                style={{ marginTop: 12 }}
                disabled={status.opened}
              >
                {status.opened
                  ? "FormSubmit opened"
                  : "Continue with FormSubmit"}
              </button>
            </form>
          )}
        </div>
      )}
      {status?.type !== "success" && (
        <form
          onSubmit={submit}
          onChange={() => {
            if (status?.type === "verification") setStatus(null);
          }}
          noValidate
          aria-label={
            consultation ? "Free consultation request" : "Business enquiry"
          }
          aria-busy={busy}
        >
          <noscript>
            <p className="form-status">
              Please enable JavaScript to send this form, or contact me directly
              by email or WhatsApp.
            </p>
          </noscript>
          <p className="small-note" style={{ margin: "0 0 20px" }}>
            Fields marked * are required.
          </p>
          <fieldset disabled={busy}>
            <legend className="sr-only">
              Your contact details and business goals
            </legend>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="fullName">Full name *</label>
                <input
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                  {...feedback("fullName")}
                />
                {fieldError("fullName")}
              </div>
              <div className="field">
                <label htmlFor="email">Email address *</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  {...feedback("email")}
                />
                {fieldError("email")}
              </div>
              <div className="field field-full">
                <label htmlFor="businessName">
                  Business name <span>(optional)</span>
                </label>
                <input
                  id="businessName"
                  name="businessName"
                  autoComplete="organization"
                  maxLength={150}
                  {...feedback("businessName")}
                />
                {fieldError("businessName")}
              </div>
              <div className="field field-full">
                <label htmlFor="website">
                  Website or social media link <span>(optional)</span>
                </label>
                <input
                  id="website"
                  name="website"
                  type="url"
                  placeholder="https://"
                  maxLength={500}
                  {...feedback("website")}
                />
                {fieldError("website")}
              </div>
              <div className="field field-full">
                <label htmlFor="phone">
                  Phone or WhatsApp number <span>(optional)</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={40}
                  {...feedback("phone")}
                />
                {fieldError("phone")}
              </div>
              <div className="field field-full">
                <label htmlFor="service">Service of interest *</label>
                <select
                  id="service"
                  name="service"
                  required
                  defaultValue=""
                  {...feedback("service")}
                >
                  <option value="" disabled>
                    Select a service
                  </option>
                  {serviceOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                {fieldError("service")}
              </div>
              <div className="field field-full">
                <label htmlFor="message">Business goals or message *</label>
                <textarea
                  id="message"
                  name="message"
                  required
                  minLength={10}
                  maxLength={5000}
                  placeholder="What does your business offer? What’s your main marketing challenge, and what would you like to improve?"
                  {...feedback("message")}
                />
                {fieldError("message")}
              </div>
            </div>
            <div className="honeypot" aria-hidden="true">
              <label htmlFor="companyFax">Leave this field empty</label>
              <input
                name="companyFax"
                id="companyFax"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
            {available && turnstileSiteKey && (
              <>
                <Script
                  src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                  strategy="afterInteractive"
                  onReady={mountTurnstile}
                  onError={() =>
                    setStatus({
                      type: "error",
                      message:
                        "Spam protection couldn’t load. Please contact me directly by email or WhatsApp.",
                    })
                  }
                />
                <div ref={tokenBox} style={{ marginTop: 20 }} />
              </>
            )}
            <p className="form-privacy">
              I’ll use your details to respond to your enquiry and discuss your
              business needs. Please don’t include sensitive information.{" "}
              <Link href="/privacy">Read the privacy information.</Link>
            </p>
            <button
              disabled={!available || busy || status?.type === "verification"}
              className="button button-primary form-submit"
              type="submit"
            >
              {busy ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="loading-spinner"
                    aria-hidden="true"
                  />
                  Sending your request…
                </>
              ) : !available ? (
                "Online form currently unavailable"
              ) : consultation ? (
                "Request My Free Consultation"
              ) : (
                "Send Enquiry"
              )}
            </button>
          </fieldset>
        </form>
      )}
    </div>
  );
}
