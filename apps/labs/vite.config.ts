import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const crossOriginIsolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

/**
 * Prevents bundling the ~26 MB onnxruntime-web WASM asset into `dist/assets/`
 * (exceeds Cloudflare Workers Static Assets 25 MiB per-file limit).
 * At runtime, `embedding.worker.ts` loads ONNX Runtime WASM from jsDelivr CDN.
 */
function excludeOversizedOrtWasm(): Plugin {
  return {
    name: "exclude-oversized-ort-wasm",
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (/ort-wasm.*\.wasm$/.test(fileName)) {
          delete bundle[fileName];
        }
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), excludeOversizedOrtWasm()],
  server: {
    headers: crossOriginIsolationHeaders,
  },
  preview: {
    headers: crossOriginIsolationHeaders,
  },
  optimizeDeps: {
    exclude: ["@sqlite.org/sqlite-wasm"],
  },
  worker: {
    format: "es",
    plugins: () => [excludeOversizedOrtWasm()],
  },
});
