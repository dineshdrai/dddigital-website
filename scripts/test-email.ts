import nextEnv from "@next/env";
import { randomUUID } from "node:crypto";
nextEnv.loadEnvConfig(process.cwd(), true);
const { readEmailConfiguration } = await import("../src/lib/email-config");
const { enquirySchema } = await import("../src/lib/enquiry-schema");
const { EmailDeliveryError, sendEnquiry } = await import("../src/lib/email");
const { site } = await import("../src/lib/site");
const config = readEmailConfiguration();
if (!config.configured) {
  console.error(
    "Email configuration is missing or invalid. No email was sent.",
  );
  process.exitCode = 1;
} else {
  try {
    const result = await sendEnquiry(
      enquirySchema.parse({
        fullName: "Website delivery test",
        email: site.email,
        businessName: site.brand,
        website: "http://127.0.0.1:3000/",
        phone: `+${site.whatsappInternational}`,
        service: "Not sure yet",
        message: `Authorised consultation form delivery test (${new Date().toISOString()}). Please confirm receipt. This is a website test, not a customer enquiry. No call has been booked.`,
        intent: "consultation",
        companyFax: "",
        startedAt: Date.now() - 10000,
        requestId: randomUUID(),
      }),
    );
    console.log(
      JSON.stringify(
        {
          provider: result.provider,
          httpStatus: result.httpStatus,
          emailId: result.id,
          recipient: config.recipient,
          accepted: true,
          inboxDeliveryConfirmed: false,
        },
        null,
        2,
      ),
    );
    console.log(
      "The provider accepted the test for processing. Confirm actual receipt in the business inbox.",
    );
  } catch (error) {
    console.error(
      error instanceof EmailDeliveryError
        ? error.message
        : "Email acceptance could not be confirmed.",
    );
    console.error(
      "No delivery is claimed. If FormSubmit explicitly requested activation, check the receiving inbox for its Activate Form email.",
    );
    process.exitCode = 1;
  }
}
