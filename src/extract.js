import { readFile } from "node:fs/promises";
import lzstring from "lz-string";

const { decompressFromBase64 } = lzstring;

/**
 * Obsidian's Excalidraw plugin stores the scene in a markdown file in one of
 * two ways, depending on the user's "compress" setting:
 *
 *   ```compressed-json
 *   <lz-string base64 blob, line-wrapped>
 *   ```
 *
 *   ```json
 *   { "type": "excalidraw", "elements": [...], "appState": {...} }
 *   ```
 *
 * This module finds whichever fenced block is present and returns a parsed
 * Excalidraw scene object: { elements, appState, files }.
 */

const FENCE_RE = /```(compressed-json|json)\r?\n([\s\S]*?)\r?\n```/;

export class ExtractError extends Error {}

/**
 * @param {string} filePath - path to a .excalidraw.md (or .excalidraw / .json) file
 * @returns {Promise<{elements: object[], appState: object, files: object}>}
 */
export async function extractSceneFromFile(filePath) {
  const raw = await readFile(filePath, "utf8");
  return extractSceneFromText(raw, filePath);
}

/**
 * @param {string} raw - raw file contents
 * @param {string} [sourceLabel] - used only for error messages
 */
export function extractSceneFromText(raw, sourceLabel = "<input>") {
  const trimmed = raw.trim();

  // Plain .excalidraw / .json files: the whole file IS the scene JSON.
  if (trimmed.startsWith("{")) {
    return normalizeScene(parseJson(trimmed, sourceLabel));
  }

  const match = raw.match(FENCE_RE);
  if (!match) {
    throw new ExtractError(
      `Could not find a \`\`\`compressed-json or \`\`\`json code block in ${sourceLabel}. ` +
        `Is this a valid Obsidian Excalidraw (.excalidraw.md) file?`
    );
  }

  const [, fenceType, body] = match;

  if (fenceType === "json") {
    return normalizeScene(parseJson(body.trim(), sourceLabel));
  }

  // compressed-json: strip all whitespace/newlines introduced by markdown
  // line-wrapping before handing the blob to lz-string. This is required —
  // decompression silently fails otherwise.
  const cleaned = body.replace(/\s+/g, "");
  const decompressed = decompressFromBase64(cleaned);

  if (!decompressed) {
    throw new ExtractError(
      `Failed to decompress the Excalidraw data in ${sourceLabel}. ` +
        `The lz-string payload may be corrupted or in an unexpected format.`
    );
  }

  return normalizeScene(parseJson(decompressed, sourceLabel));
}

function parseJson(text, sourceLabel) {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new ExtractError(
      `Decompressed data in ${sourceLabel} is not valid JSON: ${err.message}`
    );
  }
}

function normalizeScene(scene) {
  if (!scene || typeof scene !== "object") {
    throw new ExtractError("Parsed scene is not an object.");
  }
  return {
    elements: Array.isArray(scene.elements) ? scene.elements : [],
    appState: scene.appState && typeof scene.appState === "object" ? scene.appState : {},
    files: scene.files && typeof scene.files === "object" ? scene.files : {},
  };
}
