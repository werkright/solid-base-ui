// Renders every page of the built app to static HTML in dist/client, ready for GitHub Pages.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pages } from "../src/generated/pages.ts";

const site = join(import.meta.dirname, "..");
const out = join(site, "dist/client");
const { handleRequest } = await import(join(site, "dist/server/server.js"));

async function render(path: string) {
  const response: Response = await handleRequest(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      renderMode: "async",
    },
  );
  const html = await response.text();
  if (!html.includes("</html>"))
    throw new Error(`${path} rendered no document (status ${response.status})`);
  return { status: response.status, html };
}

let count = 0;
for (const path of Object.keys(pages)) {
  const { status, html } = await render(path);
  if (status !== 200) throw new Error(`${path} answered ${status}`);
  // GitHub Pages serves /components/popover from components/popover.html without a redirect.
  const file =
    path === "/" ? join(out, "index.html") : join(out, `${path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  count++;
}

const notFound = await render("/404");
writeFileSync(join(out, "404.html"), notFound.html);

// "View as Markdown" links point at the docs themselves.
cpSync(join(site, "../docs"), out, { recursive: true });
writeFileSync(join(out, "CNAME"), "base-ui.werkright.com\n");
writeFileSync(join(out, ".nojekyll"), "");
console.log(`Prerendered ${count} pages and 404.html`);
