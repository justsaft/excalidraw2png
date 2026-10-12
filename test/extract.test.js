import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { extractSceneFromFile, extractSceneFromText, ExtractError } from "../src/extract.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = join(__dirname, "..", "test-fixtures", "sample.excalidraw.md");

const scene = await extractSceneFromFile(fixture);
assert.equal(scene.elements.length, 2, "should extract both elements");
assert.equal(scene.elements[0].text, "Hello OCR");
assert.equal(scene.appState.viewBackgroundColor, "#ffffff");
console.log("extract: compressed-json fixture OK");

const plainJsonScene = extractSceneFromText(
  JSON.stringify({ type: "excalidraw", elements: [{ id: "x", type: "rectangle" }] })
);
assert.equal(plainJsonScene.elements.length, 1);
console.log("extract: plain JSON scene OK");

assert.throws(() => extractSceneFromText("no code block here"), ExtractError);
console.log("extract: missing fence raises ExtractError OK");

console.log("All extract tests passed.");
