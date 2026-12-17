import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { generate } from "./markdown/generate.ts";

const site = fileURLToPath(new URL(".", import.meta.url));
const docs = fileURLToPath(new URL("../docs", import.meta.url));
const demos = fileURLToPath(new URL("./src/demos", import.meta.url));
const library = fileURLToPath(new URL("../src", import.meta.url));
// SITE_GENERATED lets several dev servers run side by side without sharing generated files.
const generated = fileURLToPath(
  new URL(process.env.SITE_GENERATED ?? "./src/generated", import.meta.url),
);

// Renders docs/*.md and the demo sources into src/generated before Vite reads the app,
// and again whenever a doc or demo changes in dev.
function docsPages(): Plugin {
  return {
    name: "solid-base-ui-docs",
    buildStart() {
      generate(site, generated);
    },
    configureServer(server) {
      server.watcher.add(docs);
      server.watcher.on("all", (_event, file) => {
        if (file.startsWith(docs) || file.startsWith(demos))
          generate(site, generated);
      });
    },
  };
}

export default defineConfig({
  plugins: [
    docsPages(),
    solid({
      start: {
        app: "./src/app.tsx",
        document: "./src/document.tsx",
        renderMode: "async",
      },
      ssr: true,
      extensions: [".jsx", ".tsx"],
    }),
    fileRoutes({ types: true }),
    tailwindcss(),
  ],
  resolve: {
    alias: [
      // The site always shows the library as it is in this repo.
      {
        find: /^@werkright\/solid-base-ui\/(.+)$/,
        replacement: `${library}/$1/index.tsx`,
      },
      { find: /^@\/generated\//, replacement: `${generated}/` },
      { find: /^@\//, replacement: `${site}src/` },
    ],
    dedupe: ["solid-js", "@solidjs/web"],
  },
  server: { port: Number(process.env.PORT ?? 3200), strictPort: true },
  // Pages carry their highlighted code as templates, so their chunks are large but load one per page.
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1024,
  },
});
