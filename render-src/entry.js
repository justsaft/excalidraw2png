// This file is bundled (via esbuild, see scripts/build-renderer.js) into a
// single self-contained script that a headless browser page loads. It does
// NOT mount any React UI — it only exposes Excalidraw's export utilities,
// which do their own canvas/SVG rendering internally.
import { exportToBlob, restore } from "@excalidraw/excalidraw";

window.ExcalidrawRenderer = {
  /**
   * Renders a scene to a PNG and returns a base64 data URL.
   * @param {{elements: object[], appState: object, files: object}} scene
   * @param {{scale: number, background: string|null, padding: number}} options
   */
  async renderPng(scene, options) {
    const restored = restore(
      { elements: scene.elements, appState: scene.appState, files: scene.files },
      null,
      null
    );

    const appState = {
      ...restored.appState,
      exportBackground: options.background !== null,
      exportWithDarkMode: false,
      viewBackgroundColor: options.background || restored.appState.viewBackgroundColor || "#ffffff",
    };

    const blob = await exportToBlob({
      elements: restored.elements,
      appState,
      files: restored.files,
      mimeType: "image/png",
      quality: 1,
      exportPadding: options.padding,
      getDimensions: (width, height) => ({
        width: Math.round(width * options.scale),
        height: Math.round(height * options.scale),
        scale: options.scale,
      }),
    });

    const arrayBuffer = await blob.arrayBuffer();
    let binary = "";
    const bytes = new Uint8Array(arrayBuffer);
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  },
};
