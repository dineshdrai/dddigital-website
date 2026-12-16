import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Writable } from "node:stream";
import { readFile, writeFile, rename, chmod } from "node:fs/promises";
import { readEmailConfiguration } from "../src/lib/email-config";
import { site } from "../src/lib/site";

class PromptOutput extends Writable {
  hidden = false;
  isTTY = true;
  columns = stdout.columns || 80;
  _write(
    chunk: Buffer,
    _encoding: BufferEncoding,
    done: (error?: Error | null) => void,
  ) {
    if (this.hidden) done();
    else stdout.write(chunk, done);
  }
}
console.log(`Configure Resend to send consultation requests to ${site.email}.`);
console.log(
  `Create a Resend account at https://resend.com/signup. For an onboarding@resend.dev test sender, the account email must be ${site.email}.`,
);
console.log(
  "Create a Sending-access API key at https://resend.com/api-keys. For production, use a sender on your verified domain.",
);
console.log(
  "Enter the key here privately, never in chat. No test email is sent by setup.",
);
if (!process.argv.includes("--help")) {
  if (!stdin.isTTY) {
    console.error(
      "Run npm run email:setup in an interactive terminal in this project.",
    );
    process.exitCode = 1;
  } else {
    const output = new PromptOutput();
    const prompt = createInterface({ input: stdin, output, terminal: true });
    const controller = new AbortController();
    prompt.on("SIGINT", () => controller.abort());
    try {
      const from =
        (
          await prompt.question(
            "Authorised sender [onboarding@resend.dev for testing]: ",
            { signal: controller.signal },
          )
        ).trim() || "onboarding@resend.dev";
      stdout.write("Resend API key (hidden): ");
      output.hidden = true;
      const key = await prompt.question("", { signal: controller.signal });
      output.hidden = false;
      stdout.write("\n");
      const config = readEmailConfiguration({
        EMAIL_PROVIDER: "resend",
        RESEND_API_KEY: key,
        EMAIL_FROM: from,
      });
      if (!config.configured || config.provider !== "resend") {
        if (!config.configured)
          config.issues.forEach((issue) => console.error(issue.message));
        console.error("No settings were changed.");
        process.exitCode = 1;
      } else {
        let previous = "";
        try {
          previous = await readFile(".env.local", "utf8");
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }
        let updated = previous.replace(
          /^[ \t]*(?:EMAIL_PROVIDER|FORMSPREE_ENDPOINT)[ \t]*=.*\r?\n?/gm,
          "",
        );
        for (const [name, value] of Object.entries({
          EMAIL_PROVIDER: "resend",
          RESEND_API_KEY: config.apiKey,
          EMAIL_FROM: config.from,
        })) {
          const line = `${name}=${JSON.stringify(value).replace(/\$/g, "\\$")}`;
          const pattern = new RegExp(`^[ \\t]*${name}[ \\t]*=.*$`, "gm");
          updated = pattern.test(updated)
            ? updated.replace(pattern, () => line)
            : `${updated}${updated && !updated.endsWith("\n") ? "\n" : ""}${line}\n`;
        }
        const temporary = `.env.local.resend-${process.pid}`;
        await writeFile(temporary, updated, { mode: 0o600, flag: "wx" });
        await rename(temporary, ".env.local");
        await chmod(".env.local", 0o600);
        console.log(
          "Resend settings saved privately to .env.local. Restart the preview, then run npm run email:check and npm run test:form:live.",
        );
        console.log(
          `Actual delivery must be verified in the ${site.email} inbox after Resend confirms acceptance.`,
        );
      }
    } catch {
      output.hidden = false;
      console.error(
        "Setup was cancelled or could not save the settings. No credentials were displayed.",
      );
      process.exitCode = 1;
    } finally {
      output.hidden = false;
      prompt.close();
    }
  }
}
