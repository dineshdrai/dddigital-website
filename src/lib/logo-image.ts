import { readFileSync } from "node:fs";
import path from "node:path";

// Embed the shared teal artwork in generated metadata images without an
// external image request. Page logos use the same public asset through next/image.
export function logoDataUrl() {
  const bytes = readFileSync(
    path.join(process.cwd(), "public/brand/dinesh-d-digital-logo-teal.svg"),
  );
  return `data:image/svg+xml;base64,${bytes.toString("base64")}`;
}
