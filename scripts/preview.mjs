import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { openSync, closeSync, mkdirSync, writeFileSync } from "node:fs";
import { createConnection } from "node:net";
import path from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const url = "http://127.0.0.1:3000/";
const output = path.join(root, "test-results");
const logPath = path.join(output, "preview-server.log");

async function ready() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return response.ok && (await response.text()).includes("Dinesh D Digital");
  } catch {
    return false;
  }
}
function portOccupied() {
  return new Promise((resolve) => {
    const socket = createConnection({ host: "127.0.0.1", port: 3000 });
    const finish = (occupied) => {
      socket.destroy();
      resolve(occupied);
    };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.setTimeout(1000, () => finish(false));
  });
}
try {
  if (await ready()) {
    console.log("Your website preview is already running.");
  } else {
    if (await portOccupied())
      throw new Error(
        `Port 3000 is occupied but the website is not ready. Check ${logPath}. No existing process was stopped.`,
      );
    execFileSync("npm", ["run", "blog", "--", "bootstrap"], {
      cwd: root,
      stdio: "inherit",
    });
    const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
    mkdirSync(output, { recursive: true });
    const log = openSync(logPath, "a", 0o600);
    const child = spawn(
      process.execPath,
      [next, "dev", "--hostname", "127.0.0.1", "--port", "3000"],
      {
        cwd: root,
        detached: true,
        stdio: ["ignore", log, log],
      },
    );
    closeSync(log);
    let launchError;
    child.once("error", (error) => {
      launchError = error;
    });
    child.unref();
    if (child.pid)
      writeFileSync(path.join(output, "preview-server.pid"), `${child.pid}\n`);
    const deadline = Date.now() + 45000;
    while (!(await ready())) {
      if (launchError) throw launchError;
      if (Date.now() > deadline)
        throw new Error(`The preview did not become ready. Check ${logPath}.`);
      await delay(500);
    }
    console.log(
      "Your website preview has started and passed its loading check.",
    );
  }
  console.log(url);
  if (process.argv.includes("--open") && process.platform === "darwin") {
    const opener = spawn("/usr/bin/open", [url], {
      stdio: "ignore",
      detached: true,
    });
    opener.on("error", () => console.error(`Open ${url} in your browser.`));
    opener.unref();
  }
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Could not start the preview.",
  );
  process.exitCode = 1;
}
