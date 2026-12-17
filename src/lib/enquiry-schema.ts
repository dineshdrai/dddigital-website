import { z } from "zod";
export const serviceOptions = [
  "Digital Marketing Strategy",
  "Meta Ads",
  "Email Marketing and Automation",
  "Not sure yet",
] as const;
export const enquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(100, "Please use 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254),
  businessName: z
    .string()
    .trim()
    .max(150, "Please use 150 characters or fewer.")
    .default(""),
  website: z
    .string()
    .trim()
    .max(500)
    .refine((value) => {
      if (!value) return true;
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    }, "Use a full link beginning with https:// or http://.")
    .default(""),
  phone: z
    .string()
    .trim()
    .max(40, "Please use 40 characters or fewer.")
    .refine((value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, "");
      return (
        /^\+?[\d\s().-]+$/.test(value) &&
        digits.length >= 7 &&
        digits.length <= 15
      );
    }, "Enter a valid phone or WhatsApp number with 7 to 15 digits, or leave it blank.")
    .default(""),
  service: z.enum(serviceOptions, {
    error: "Please select a service of interest.",
  }),
  message: z
    .string()
    .trim()
    .min(10, "Please tell me a little more (at least 10 characters).")
    .max(5000, "Please use 5,000 characters or fewer."),
  intent: z.enum(["consultation", "enquiry"]),
  companyFax: z.string().max(0, "Submission could not be accepted."),
  startedAt: z.number().int().positive(),
  requestId: z.string().uuid(),
  turnstileToken: z.string().max(2048).optional(),
});
export type Enquiry = z.infer<typeof enquirySchema>;
export type FieldErrors = Partial<Record<keyof Enquiry, string>>;
export const enquiryResponseSchema = z.object({
  accepted: z.boolean().optional(),
  deliveryUnconfirmed: z.boolean().optional(),
  formSubmitHandoff: z.boolean().optional(),
  message: z.string().min(1).max(1000),
  errors: z.record(z.string(), z.string().max(500)).optional(),
});
export function validationErrors(error: z.ZodError): FieldErrors {
  return Object.fromEntries(
    error.issues.map((issue) => [issue.path[0], issue.message]),
  );
}
