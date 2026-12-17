// Serves dist/client the way GitHub Pages does: `/a/b` from `a/b.html`, unknown paths with 404.html.
import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

const root = join(import.meta.dirname, "../dist/client");
const port = Number(process.env.PORT ?? 4310);

const file = (path: string) => {
  const target = normalize(join(root, decodeURIComponent(path)));
  if (!target.startsWith(root)) return undefined;
  for (const candidate of [
    target,
    `${target}.html`,
    join(target, "index.html"),
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return undefined;
};

const server = Bun.serve({
  port,
  fetch(request) {
    const found = file(new URL(request.url).pathname);
    if (found) return new Response(Bun.file(found));
    return new Response(Bun.file(join(root, "404.html")), {
      status: 404,
      headers: { "content-type": "text/html" },
    });
  },
});
console.log(`Serving ${root} on ${server.url.href}`);
