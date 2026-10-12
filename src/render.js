import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { access } from "node:fs/promises";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE_PATH = join(__dirname, "..", "render", "template.html");
const BUNDLE_PATH = join(__dirname, "..", "render", "bundle.js");

export class RenderError extends Error {}

/**
 * Renders an Excalidraw scene to a PNG buffer using headless Chromium.
 * @param {{elements: object[], appState: object, files: object}} scene
 * @param {{scale?: number, background?: string|null, padding?: number}} [options]
 * @returns {Promise<Buffer>}
 */
export async function renderSceneToPng(scene, options = {}) {
  await ensureBundleExists();

  const { scale = 2, background = "#ffffff", padding = 10, executablePath } = options;

  const launchOptions = { args: ["--no-sandbox"] };
  const resolvedExecutablePath = executablePath || process.env.EXCALIDRAW_CHROMIUM_PATH;
  if (resolvedExecutablePath) {
    launchOptions.executablePath = resolvedExecutablePath;
  }

  let browser;
  try {
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage();
    await page.goto(`file://${TEMPLATE_PATH}`);
    await page.waitForFunction(() => !!window.ExcalidrawRenderer);

    const base64Png = await page.evaluate(
      ([scene, options]) => window.ExcalidrawRenderer.renderPng(scene, options),
      [scene, { scale, background, padding }]
    );

    return Buffer.from(base64Png, "base64");
  } catch (err) {
    throw new RenderError(`Rendering failed: ${err.message}`);
  } finally {
    if (browser) await browser.close();
  }
}

async function ensureBundleExists() {
  try {
    await access(BUNDLE_PATH);
  } catch {
    throw new RenderError(
      `render/bundle.js is missing. Run "npm run build" (or "npm install") first.`
    );
  }
}
