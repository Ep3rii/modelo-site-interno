import {
  defineConfig,
  minimal2023Preset,
} from "@vite-pwa/assets-generator/config";

// Gera os ícones do PWA a partir do favicon: `npm run generate-pwa-assets`.
// Ao trocar public/favicon.svg, rode o comando novamente e versione os PNGs.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    ...minimal2023Preset,
    maskable: {
      ...minimal2023Preset.maskable,
      resizeOptions: { background: "#1e3a8a" },
    },
    apple: {
      ...minimal2023Preset.apple,
      resizeOptions: { background: "#1e3a8a" },
    },
  },
  images: ["public/favicon.svg"],
});
