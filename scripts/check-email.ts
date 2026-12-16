import nextEnv from "@next/env";
nextEnv.loadEnvConfig(process.cwd(), true);
const { readEmailConfiguration } = await import("../src/lib/email-config");
const config = readEmailConfiguration();
if (!config.configured) {
  config.issues.forEach((issue) =>
    console.error(`${issue.field}: ${issue.message}`),
  );
  console.error(
    "Run npm run email:setup to enter credentials privately. No email was sent.",
  );
  process.exitCode = 1;
} else {
  console.log(
    `${config.provider === "formsubmit" ? "FormSubmit" : "Resend"} configuration is present. Recipient: ${config.recipient}.`,
  );
  console.log(
    "This check does not confirm provider acceptance or inbox delivery. Run npm run test:form:live to send a real enquiry through the website.",
  );
}
