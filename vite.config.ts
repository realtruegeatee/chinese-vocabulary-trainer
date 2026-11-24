// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [VitePWA({
    outDir: "dist/client",
    registerType: "autoUpdate",
    injectRegister: null,
    devOptions: { enabled: false },
    manifest: {
      name: "Hanzi Heft", short_name: "Hanzi Heft", lang: "de",
      id: "/", start_url: "/offline", scope: "/", display: "standalone",
      theme_color: "#c73116", background_color: "#faf7f0",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ],
    },
    workbox: {
      globPatterns: ["**/*.{js,css,png,ico,woff2}"],
      additionalManifestEntries: [{ url: "/offline", revision: new Date().toISOString() }],
      navigateFallback: null,
      runtimeCaching: [
        {
          urlPattern: ({ request, url }) => request.mode === "navigate" && !/^\/(~oauth|api|_serverFn|auth)/.test(url.pathname),
          handler: "NetworkFirst",
          options: { cacheName: "hanzi-pages", networkTimeoutSeconds: 4, precacheFallback: { fallbackURL: "/offline" }, expiration: { maxEntries: 20 } },
        },
        { urlPattern: ({ url }) => url.origin === self.location.origin && /\/assets\/.*[-.][A-Za-z0-9_-]{8,}\.(js|css|woff2)$/.test(url.pathname), handler: "CacheFirst", options: { cacheName: "hanzi-assets", expiration: { maxEntries: 150 } } },
      ],
    },
  })],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
