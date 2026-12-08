import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// A page that shows every component, the type scale and the icons (`npm run gallery`).
export default defineConfig({
  root: "gallery",
  plugins: [react(), tailwindcss()],
  build: { outDir: "../gallery-dist", emptyOutDir: true },
  server: { host: "127.0.0.1", port: 5180, strictPort: true },
});
