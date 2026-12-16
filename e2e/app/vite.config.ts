import solid from "@solidjs/vite-plugin";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Every fixture is server rendered and then hydrated, so the e2e suite also covers SSR.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [
    solid({
      start: { app: "./app.tsx", document: "./document.tsx" },
      ssr: true,
    }),
  ],
  server: { port: Number(process.env.E2E_PORT ?? 4173), strictPort: true },
  build: { target: "esnext" },
});
