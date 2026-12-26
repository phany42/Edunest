import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Relative addresses, so the same build runs on any web address and inside the Android app.
  base: "./",
  // Older phones often have an older Android System WebView.
  build: { target: ["chrome100", "safari15.4"] },
});
