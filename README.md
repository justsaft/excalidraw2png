# excalidraw-md-to-png

Convert an Obsidian Excalidraw file (`.excalidraw.md`, with its compressed
JSON scene) directly into a PNG — sized and rendered so OCR tools can read
the text and shapes reliably. Built to be easy for an agent (or a human) to
call in one shot: one command in, one PNG path out.

## How it works

1. **Extract** — reads the `.excalidraw.md` file, finds the fenced
   ```` ```compressed-json ``` ```` (or plain ` ```json ` ) block Obsidian's
   Excalidraw plugin stores the scene in, strips the line-wrapping, and
   decompresses it with `lz-string`.
2. **Render** — loads the decompressed scene into a headless Chromium page
   (via Playwright) running Excalidraw's own `exportToBlob` export utility,
   so the PNG looks exactly like what you'd see in Obsidian, and saves it.

No vendor lock-in: everything runs locally, nothing is uploaded anywhere.
The Excalidraw rendering code is bundled once at install time
(`render/bundle.js`), so no CDN access is needed at run time either.

## Install

```bash
npm install
```

This also runs `playwright install chromium` once, to download a local,
sandboxed Chromium used only for rendering (not for browsing).

If your environment can't download Playwright's Chromium (e.g. a locked-down
CI or sandbox), point the tool at any system Chrome/Chromium instead — see
`--executable-path` below.

`npm install` does **not** put an `excalidraw-md-to-png` command on your
`PATH`. This package isn't published to npm, and npm doesn't link a project's
own `bin` for itself. To get the command from another project, see
[Installing into another project](#installing-into-another-project).

### Installing into another project

Prepare the checkout once — this is the step that builds `render/bundle.js`:

```bash
cd /path/to/excalidraw2png-cli
npm install
```

Then pick one:

**Global command** (symlink in npm's global prefix, e.g. `/opt/homebrew/bin`):

```bash
cd /path/to/excalidraw2png-cli
npm link
which excalidraw-md-to-png    # should print a path on your PATH
```

`npm link` points the command at the checkout itself, so rebuilds take effect
without reinstalling — but moving or deleting the checkout breaks the command.

**Per-project dependency** (no global changes):

```bash
cd /path/to/other-project
npm install /path/to/excalidraw2png-cli
npx excalidraw-md-to-png ./diagrams/flow.excalidraw.md
```

This creates `other-project/node_modules/.bin/excalidraw-md-to-png`, which
`npx` finds automatically. You can also put `node_modules/.bin` on `PATH` or
call the symlink directly.

Notes:

- Installing from a local folder only symlinks the package; it does not
  install the checkout's own dependencies. That's why the `npm install` in
  the checkout comes first.
- Neither route re-runs the renderer build. If `render/bundle.js` is missing
  (fresh checkout, `--ignore-scripts`, or a blocked install script), run
  `npm run build` in the checkout.
- An installer that blocks dependency scripts (npm 12 does by default) will
  skip `playwright install chromium`; run `npx playwright install chromium`
  once in the checkout, or use `--executable-path` with a system Chrome.
- If the command isn't on `PATH` and you don't want to link it, invoke the
  script directly: `node /path/to/excalidraw2png-cli/bin/cli.js <input>`.

## Usage

```bash
# writes ./notes/diagram.png
excalidraw-md-to-png ./notes/diagram.excalidraw.md

# custom output path
excalidraw-md-to-png ./notes/diagram.excalidraw.md -o ./out.png

# higher resolution for dense/small text (default is 3x)
excalidraw-md-to-png ./notes/diagram.excalidraw.md --scale 4

# transparent background instead of white
excalidraw-md-to-png ./notes/diagram.excalidraw.md --background none

# use a system browser instead of Playwright's bundled one
excalidraw-md-to-png ./notes/diagram.excalidraw.md --executable-path /usr/bin/chromium
```

On success the tool prints the absolute path of the PNG it wrote to stdout
(and nothing else), which makes it easy for another program or agent to
capture:

```bash
png_path=$(excalidraw-md-to-png ./notes/diagram.excalidraw.md)
```

### Options

| Flag | Default | Description |
|---|---|---|
| `-o, --output <path>` | same basename next to input, `.png` | output file path |
| `-s, --scale <number>` | `3` | resolution multiplier — raise this for small handwriting/text |
| `-p, --padding <number>` | `20` | padding (px) around the drawing's bounding box |
| `-b, --background <color>` | `#ffffff` | background color, or `none` for transparency |
| `--executable-path <path>` | Playwright's bundled Chromium | path to a system Chrome/Chromium binary; also settable via `EXCALIDRAW_CHROMIUM_PATH` |

## Programmatic use

```js
import { extractSceneFromFile } from "excalidraw-md-to-png/src/extract.js";
import { renderSceneToPng } from "excalidraw-md-to-png/src/render.js";

const scene = await extractSceneFromFile("./diagram.excalidraw.md");
const png = await renderSceneToPng(scene, { scale: 3 });
```

## Tests

```bash
npm run test:extract
```

Covers the markdown-parsing/decompression path (no browser required). The
rendering path is exercised by actually running the CLI, since it needs a
real browser.

## Notes

- Works with both compression settings of the Obsidian plugin: compressed
  (default since it added the setting) and the older/decompressed plain
  `json` block.
- Also accepts a plain `.excalidraw` or `.json` scene file directly (skips
  the markdown/decompression step).
- If a diagram embeds external image files, those are rendered from the
  `files` section of the scene as usual.
