import { site } from "../src/lib/site";
if (process.argv.includes("--resend")) {
  await import("./setup-resend");
} else {
  console.log(
    `FormSubmit is selected for ${site.email}. No account, API key or sender address setup is needed.`,
  );
  console.log(
    "Submit one test through /contact?intent=consultation. If FormSubmit confirms activation is required, open its email in the receiving inbox and click Activate Form.",
  );
  console.log(
    "Then submit a second test and verify the enquiry arrived. A timeout is not confirmation that an activation email or enquiry was sent.",
  );
}
