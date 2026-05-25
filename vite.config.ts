import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { reactRouterDevTools } from "react-router-devtools";

export default defineConfig({
  plugins: [tailwindcss(), reactRouterDevTools(), reactRouter()],
  resolve: {
    tsconfigPaths: true
  },
  build: {
    assetsInlineLimit: 0, // Disable inlining of assets to preserve original file paths
  }
  // base: "/mcq/" // Restore base for asset paths
});