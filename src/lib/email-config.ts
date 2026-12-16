import { z } from "zod";
import { site } from "./site";

// Server modules and local setup commands only. Never pass this result to a
// client component: it includes the private sending credential.
const settings = z.object({
  RESEND_API_KEY: z
    .string()
    .trim()
    .regex(/^re_[A-Za-z0-9_-]{8,}$/, "Add your Resend sending API key."),
  EMAIL_FROM: z
    .string()
    .trim()
    .min(1, "Add an authorised Resend sender address.")
    .refine((value) => {
      if (
        [...value].some(
          (character) =>
            character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
        )
      )
        return false;
      const address = value.match(/^[^<>]+<([^<>]+)>$/)?.[1] || value;
      return z.email().safeParse(address.trim()).success;
    }, "Use an email address or Dinesh D Digital <sender@your-verified-domain.com>."),
});
export function readEmailConfiguration(
  environment: Record<string, string | undefined> = process.env,
) {
  const provider = (environment.EMAIL_PROVIDER || "formsubmit").trim();
  if (provider === "formsubmit") {
    if (!z.email().safeParse(site.email).success)
      return {
        configured: false as const,
        issues: [
          {
            field: "site.email",
            message: "Add a valid business email address.",
          },
        ],
      };
    return {
      configured: true as const,
      provider: "formsubmit" as const,
      recipient: site.email,
      endpoint: `https://formsubmit.co/${encodeURIComponent(site.email).replace("%40", "@")}`,
    };
  }
  if (provider !== "resend")
    return {
      configured: false as const,
      issues: [
        { field: "EMAIL_PROVIDER", message: "Choose formsubmit or resend." },
      ],
    };
  const result = settings.safeParse({
    RESEND_API_KEY: environment.RESEND_API_KEY || "",
    EMAIL_FROM: environment.EMAIL_FROM || "",
  });
  if (!result.success)
    return {
      configured: false as const,
      issues: result.error.issues.map((issue) => ({
        field: String(issue.path[0]),
        message: issue.message,
      })),
    };
  return {
    configured: true as const,
    provider: "resend" as const,
    apiKey: result.data.RESEND_API_KEY,
    from: result.data.EMAIL_FROM,
    recipient: site.email,
  };
}
