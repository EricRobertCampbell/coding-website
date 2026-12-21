import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const packageDir = dirname(require.resolve("@react-router/dev/package.json"));
const files = [
  "dist/vite.js",
  "dist/cli/index.js",
  "dist/vite/cloudflare.js",
];

for (const file of files) {
  const path = join(packageDir, file);
  const source = readFileSync(path, "utf8");
  const updated = source.replaceAll("envFile: false", "envDir: false");
  if (updated !== source) {
    writeFileSync(path, updated);
  }
}
