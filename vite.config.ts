import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const THEME_COLOR = "#1e3a8a";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // WORDPRESS_URL vem de .env.local (veja .env.example). Sem o prefixo VITE_,
  // o valor fica restrito ao servidor de desenvolvimento e não vai para o bundle.
  const env = loadEnv(mode, process.cwd(), "");
  const wordpressUrl = env.WORDPRESS_URL || "http://localhost:8080";
  const wordpressProxy = {
    "/wp-json": {
      target: wordpressUrl,
      changeOrigin: true,
    },
  };

  // Subcaminho de publicação. O workflow do GitHub Pages define
  // BASE_PATH=/<repositório>/; no IIS (raiz do site) fica "/".
  const base = env.BASE_PATH || "/";

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: [
          "favicon.svg",
          "favicon.ico",
          "apple-touch-icon-180x180.png",
        ],
        manifest: {
          id: base,
          name: "Portal Interno",
          short_name: "Portal",
          description: "Modelo de portal interno com notícias e serviços.",
          lang: "pt-BR",
          dir: "ltr",
          categories: ["business", "productivity", "news"],
          theme_color: THEME_COLOR,
          background_color: "#f8fafc",
          // Aplicativo pensado para desktop: janela própria, sem barra do
          // navegador; minimal-ui como alternativa onde standalone não existe.
          display: "standalone",
          display_override: ["standalone", "minimal-ui"],
          start_url: base,
          scope: base,
          launch_handler: { client_mode: "focus-existing" },
          icons: [
            { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
            { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
            { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
            {
              src: "maskable-icon-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
          screenshots: [
            {
              src: "screenshot-wide.png",
              sizes: "1280x800",
              type: "image/png",
              form_factor: "wide",
              label: "Página inicial do Portal Interno",
            },
          ],
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,svg,png,ico,webp,woff2}"],
          // A captura de tela só é usada na janela de instalação.
          globIgnores: ["**/screenshot-*.png"],
          cleanupOutdatedCaches: true,
          // A API do WordPress nunca deve receber o index.html do app.
          navigateFallbackDenylist: [/\/wp-json\//],
          runtimeCaching: [
            {
              // Notícias e cards: rede primeiro; offline mostra a última cópia.
              urlPattern: ({ url }) => url.pathname.includes("/wp-json/"),
              handler: "NetworkFirst",
              options: {
                cacheName: "wordpress-api",
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 7 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Imagens das notícias (podem vir do host do WordPress).
              urlPattern: ({ request, sameOrigin }) =>
                request.destination === "image" && !sameOrigin,
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "wordpress-media",
                expiration: {
                  maxEntries: 150,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    server: { proxy: wordpressProxy },
    preview: { proxy: wordpressProxy },
  };
});
