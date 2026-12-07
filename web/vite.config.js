import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig({
  // Relative asset paths, so the build works under GitHub Pages' /voz-dictate/.
  base: "./",
  // iPhone Safari only allows the microphone on HTTPS, so serve the local dev
  // server with a self-signed certificate.
  plugins: [basicSsl()],
  // Pre-bundling breaks onnxruntime-web's lookup of its own .wasm files.
  optimizeDeps: { exclude: ["onnxruntime-web", "@desert-ant-labs/voz", "@desert-ant-labs/core"] },
  build: { target: "es2022" },
});
