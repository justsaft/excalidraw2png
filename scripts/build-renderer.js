#!/usr/bin/env node
// Bundles render-src/entry.js (+ @excalidraw/excalidraw and its React peer
// deps) into a single offline-capable browser script at render/bundle.js.
// This runs once, at install/build time — after that, no CDN or network
// access is needed to render diagrams.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

await build({
  entryPoints: [join(root, "render-src", "entry.js")],
  bundle: true,
  minify: true,
  format: "iife",
  platform: "browser",
  target: "chrome110",
  outfile: join(root, "render", "bundle.js"),
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
});

console.log("Built render/bundle.js");
