#!/usr/bin/env node
import { Command } from "commander";
import { basename, extname, dirname, join, resolve } from "node:path";
import { extractSceneFromFile, ExtractError } from "../src/extract.js";
import { renderSceneToPng, RenderError } from "../src/render.js";

const program = new Command();

program
  .name("excalidraw-md-to-png")
  .description(
    "Convert an Obsidian Excalidraw (.excalidraw.md) file into an OCR-friendly PNG."
  )
  .argument("<input>", "path to a .excalidraw.md, .excalidraw, or .json scene file")
  .option("-o, --output <path>", "output PNG path (default: alongside input, same basename)")
  .option("-s, --scale <number>", "resolution multiplier (higher = better for OCR)", "3")
  .option("-p, --padding <number>", "padding in px around the drawing", "20")
  .option(
    "-b, --background <color>",
    "background color, or 'none' for transparent",
    "#ffffff"
  )
  .option(
    "--executable-path <path>",
    "path to a system Chrome/Chromium binary (default: Playwright's bundled Chromium, " +
      "or $EXCALIDRAW_CHROMIUM_PATH)"
  )
  .action(async (input, opts) => {
    const inputPath = resolve(input);
    const outputPath = resolve(opts.output || defaultOutputPath(inputPath));

    try {
      const scene = await extractSceneFromFile(inputPath);

      if (scene.elements.length === 0) {
        console.error(`Warning: ${inputPath} contains no elements — output PNG may be blank.`);
      }

      const png = await renderSceneToPng(scene, {
        scale: Number(opts.scale),
        padding: Number(opts.padding),
        background: opts.background.toLowerCase() === "none" ? null : opts.background,
        executablePath: opts.executablePath,
      });

      const { writeFile, mkdir } = await import("node:fs/promises");
      await mkdir(dirname(outputPath), { recursive: true });
      await writeFile(outputPath, png);

      console.log(outputPath);
    } catch (err) {
      if (err instanceof ExtractError || err instanceof RenderError) {
        console.error(`Error: ${err.message}`);
        process.exit(1);
      }
      throw err;
    }
  });

program.parseAsync();

function defaultOutputPath(inputPath) {
  const dir = dirname(inputPath);
  let base = basename(inputPath);
  // strip .excalidraw.md, .excalidraw, or .json
  base = base.replace(/\.excalidraw\.md$/i, "").replace(/\.(excalidraw|json)$/i, "");
  if (base === basename(inputPath)) {
    // no known extension matched; fall back to stripping whatever extension exists
    base = basename(inputPath, extname(inputPath));
  }
  return join(dir, `${base}.png`);
}
