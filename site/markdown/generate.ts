import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { readNav, type NavPage } from "./nav.ts";
import { renderPage, type DemoDefinition, type DemoVariant } from "./page.ts";

const VARIANTS = [
  { folder: "css-modules", name: "CSS Modules" },
  { folder: "tailwind", name: "Tailwind" },
];

/** Every demo of a page: `src/demos/<slug>/<demo>/<variant>/index.tsx`, plus `index.module.css` for CSS Modules. */
function findDemos(
  siteDir: string,
  slug: string,
  imports: string[],
): DemoDefinition[] {
  const dir = join(siteDir, "src/demos", slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const variants: DemoVariant[] = [];
      for (const variant of VARIANTS) {
        const variantDir = join(dir, entry.name, variant.folder);
        const index = join(variantDir, "index.tsx");
        if (!existsSync(index)) continue;
        const importName = `Demo${imports.length}`;
        imports.push(
          `import ${importName} from "@/demos/${slug}/${entry.name}/${variant.folder}";`,
        );
        const files = [
          { name: "index.tsx", code: readFileSync(index, "utf8"), lang: "tsx" },
        ];
        const css = join(variantDir, "index.module.css");
        if (existsSync(css))
          files.push({
            name: "index.module.css",
            code: readFileSync(css, "utf8"),
            lang: "css",
          });
        variants.push({
          name: variant.name,
          importPath: importName,
          path: `${slug}/${entry.name}/${variant.folder}`,
          files,
        });
      }
      return { name: entry.name, variants };
    })
    .filter((demo) => demo.variants.length > 0);
}

export function generate(
  siteDir: string,
  outDir = join(siteDir, "src/generated"),
) {
  const docsDir = join(siteDir, "../docs");
  const nav = readNav(docsDir);
  const all: NavPage[] = nav.flatMap((section) => section.pages);
  const byFile = new Map(all.map((page) => [page.file, page.href]));
  byFile.set("README.md", "/");
  const index: NavPage = {
    title: "solid-base-ui",
    description: "",
    section: "",
    slug: "index",
    href: "/",
    file: "README.md",
  };

  rmSync(join(outDir, "pages"), { recursive: true, force: true });
  const loaders: string[] = [];
  const search: Array<{
    title: string;
    href: string;
    section: string;
    description: string;
    headings: Array<{ id: string; title: string }>;
  }> = [];
  const meta: Record<string, { title: string; description: string }> = {};
  const missing: string[] = [];

  for (const page of [index, ...all]) {
    const imports: string[] = [];
    const demos =
      page.section === "components" || page.section === "utils"
        ? findDemos(siteDir, page.slug, imports)
        : [];
    const source =
      page.section === "components" || page.section === "utils"
        ? existsSync(join(siteDir, "../src", page.slug))
          ? `src/${page.slug}`
          : undefined
        : undefined;
    const result = renderPage({
      markdown: readFileSync(join(docsDir, page.file), "utf8"),
      file: page.file,
      source,
      demos,
      resolveDoc: (file) => byFile.get(file),
    });
    const unused = demos
      .filter((demo) => !result.demosUsed.includes(demo.name))
      .map((demo) => demo.name);
    if (unused.length)
      missing.push(
        `${page.file}: demos without a matching heading: ${unused.join(", ")}`,
      );
    if (process.env.SITE_DEBUG && result.leftover.length)
      missing.push(
        `${page.file}: code after demo in ${[...new Set(result.leftover)].join(", ")}`,
      );
    const target = join(
      outDir,
      "pages",
      page.section || ".",
      `${page.slug}.tsx`,
    );
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(
      target,
      [
        "// Generated from docs/ by site/markdown/generate.ts. Do not edit.",
        `import { CodeBlock } from "@/components/content/code-block";`,
        `import { Demo } from "@/components/demo/demo";`,
        `import { GitHubIcon, MarkdownIcon } from "@/components/icons/icons";`,
        `import { PageShell } from "@/components/layout/page-shell";`,
        ...imports,
        "",
        `export const toc = ${JSON.stringify(result.toc)};`,
        "",
        "export default function Page() {",
        `  return (<PageShell title={${JSON.stringify(result.title)}} toc={toc}>${result.source}</PageShell>);`,
        "}",
        "",
      ].join("\n"),
    );
    const modulePath = `./pages/${page.section ? `${page.section}/` : ""}${page.slug}`;
    loaders.push(
      `  ${JSON.stringify(page.href)}: () => import(${JSON.stringify(modulePath)}),`,
    );
    meta[page.href] = {
      title: result.title,
      description: page.description || result.description,
    };
    search.push({
      title: page.title,
      href: page.href,
      section:
        nav.find((section) => section.pages.includes(page))?.name ?? "Overview",
      description: page.description,
      headings: result.headings,
    });
  }

  writeFileSync(
    join(outDir, "pages.ts"),
    [
      "// Generated from docs/ by site/markdown/generate.ts. Do not edit.",
      `import type { Component } from "solid-js";`,
      "",
      "export type TocItem = { id: string; title: string; children: TocItem[] };",
      "export type PageModule = { default: Component; toc: TocItem[] };",
      "",
      "export const pages: Record<string, () => Promise<PageModule>> = {",
      ...loaders,
      "};",
      "",
      `export const meta: Record<string, { title: string; description: string }> = ${JSON.stringify(meta, null, 2)};`,
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(outDir, "nav.ts"),
    [
      "// Generated from docs/README.md by site/markdown/generate.ts. Do not edit.",
      `export const nav = ${JSON.stringify(
        nav.map((section) => ({
          name: section.name,
          pages: section.pages.map((page) => ({
            title: page.title,
            href: page.href,
          })),
        })),
        null,
        2,
      )};`,
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(outDir, "search.ts"),
    [
      "// Generated from docs/ by site/markdown/generate.ts. Do not edit.",
      `export const searchIndex = ${JSON.stringify(search)};`,
      "",
    ].join("\n"),
  );
  return { pages: all.length + 1, missing };
}

if (import.meta.main) {
  const result = generate(join(import.meta.dirname, ".."));
  console.log(`Generated ${result.pages} pages`);
  for (const line of result.missing) console.warn(line);
}
