import { readFileSync } from "node:fs";
import { join } from "node:path";

export type NavPage = {
  title: string;
  description: string;
  section: string;
  slug: string;
  href: string;
  file: string;
};

export type NavSection = { name: string; pages: NavPage[] };

const SECTION_NAMES: Record<string, string> = {
  Overview: "Overview",
  Handbook: "Handbook",
  Components: "Components",
  Utilities: "Utils",
};

/** The sidebar comes from the tables in docs/README.md, so the docs index stays the one list of pages. */
export function readNav(docsDir: string): NavSection[] {
  const readme = readFileSync(join(docsDir, "README.md"), "utf8");
  const sections: NavSection[] = [];
  let current: NavSection | undefined;
  for (const line of readme.split("\n")) {
    const heading = /^## (.+)$/.exec(line);
    if (heading) {
      const name = SECTION_NAMES[heading[1].trim()];
      current = name ? { name, pages: [] } : undefined;
      if (current) sections.push(current);
      continue;
    }
    const row =
      /^\| \[(.+?)\]\(\.\/([a-z-]+)\/([a-z-]+)\.md\) \| (.+) \|$/.exec(line);
    if (row && current) {
      const [, title, section, slug, description] = row;
      current.pages.push({
        title,
        description: description.replace(/\[(.+?)\]\(.+?\)/g, "$1"),
        section,
        slug,
        href: `/${section}/${slug}`,
        file: `${section}/${slug}.md`,
      });
    }
  }
  const components = sections.find((section) => section.name === "Components");
  components?.pages.sort((a, b) => a.title.localeCompare(b.title, "en"));
  return sections;
}
