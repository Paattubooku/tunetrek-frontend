import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  server: { port: 5173 },
  preview: { port: 5173 },
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        // Split heavy vendors so app code changes don't bust their cache.
        manualChunks(id: string) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id)) return "react";
          if (/[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return "motion";
          if (/[\\/](@radix-ui|radix-ui|vaul|cmdk|sonner|embla-carousel[^\\/]*)[\\/]/.test(id)) return "ui";
          return undefined;
        },
      },
    },
  },
});
