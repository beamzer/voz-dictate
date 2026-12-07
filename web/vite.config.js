import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { readFileSync, writeFileSync } from "node:fs";

// Stamp the service worker so every build gets its own cache name.
const stampServiceWorker = {
  name: "stamp-service-worker",
  apply: "build",
  closeBundle() {
    const path = "dist/sw.js";
    writeFileSync(path, readFileSync(path, "utf8").replace("__BUILD__", Date.now().toString(36)));
  },
};

export default defineConfig({
  // Relative asset paths, so the build works under GitHub Pages' /voz-dictate/.
  base: "./",
  // iPhone Safari only allows the microphone on HTTPS, so serve the local dev
  // server with a self-signed certificate.
  plugins: [basicSsl(), stampServiceWorker],
  // Pre-bundling breaks onnxruntime-web's lookup of its own .wasm files.
  optimizeDeps: { exclude: ["onnxruntime-web", "@desert-ant-labs/voz", "@desert-ant-labs/core"] },
  build: { target: "es2022" },
});
