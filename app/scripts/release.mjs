import { cpSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = new URL("../../", import.meta.url);
if (
  !existsSync(new URL(".nojekyll", root)) ||
  !readFileSync(new URL("index.html", root), "utf8").includes("carzip-build")
)
  throw Error("Run in the CarZip repository.");
// Keep the previous hashed files available for tabs with a cached HTML response.
// Only copy the output from Vite. Never copy env files or local test data.
for (const name of [
  "assets",
  "images",
  "fonts",
  "vendor",
  "apple-touch-icon.png",
  "manifest.webmanifest",
  "index.html",
]) {
  cpSync(new URL("../dist/" + name, import.meta.url), new URL(name, root), {
    recursive: true,
  });
}
console.log("Prepared GitHub Pages in", fileURLToPath(root));
