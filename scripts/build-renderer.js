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
  // Both are read at bundle-load time. Without the IS_PREACT define, the
  // bundle references a bare `process` and throws in the browser before
  // window.ExcalidrawRenderer is assigned.
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.IS_PREACT": '"false"',
  },
  loader: { ".woff2": "dataurl", ".woff": "dataurl" },
});

console.log("Built render/bundle.js");
