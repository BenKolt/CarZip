import { defineConfig } from "vite";
const release = String(Date.now());
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "carzip-version",
      transformIndexHtml(html) {
        return html.replace("__BUILD__", release);
      },
    },
  ],
  build: {
    cssMinify: false,
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "supabase", test: /@supabase/ }] },
      },
      onwarn(warning, warn) {
        if (
          warning.code === "MODULE_LEVEL_DIRECTIVE" &&
          warning.message.includes("use client")
        )
          return;
        warn(warning);
      },
    },
    chunkSizeWarningLimit: 650,
  },
});
