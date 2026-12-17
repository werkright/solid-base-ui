import { searchIndex } from "@/generated/search";

export type SearchResult = {
  id: string;
  title: string;
  heading?: string;
  href: string;
};
export type SearchGroup = { value: string; items: SearchResult[] };

const LIMIT = 40;

/** Matches page titles first, then descriptions, then section headings, grouped by sidebar section. */
export function search(query: string): SearchGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (text: string) =>
    words.every((word) => text.toLowerCase().includes(word));
  const scored: Array<{
    section: string;
    score: number;
    result: SearchResult;
  }> = [];
  for (const page of searchIndex) {
    if (!words.length) {
      scored.push({
        section: page.section,
        score: 0,
        result: { id: page.href, title: page.title, href: page.href },
      });
      continue;
    }
    if (matches(page.title)) {
      scored.push({
        section: page.section,
        score: 3,
        result: { id: page.href, title: page.title, href: page.href },
      });
    } else if (matches(`${page.title} ${page.description}`)) {
      scored.push({
        section: page.section,
        score: 2,
        result: { id: page.href, title: page.title, href: page.href },
      });
    }
    for (const heading of page.headings) {
      if (matches(`${page.title} ${heading.title}`) && !matches(page.title)) {
        scored.push({
          section: page.section,
          score: 1,
          result: {
            id: `${page.href}#${heading.id}`,
            title: page.title,
            heading: heading.title,
            href: `${page.href}#${heading.id}`,
          },
        });
      }
    }
  }
  const top = scored.toSorted((a, b) => b.score - a.score).slice(0, LIMIT);
  const groups = new Map<string, SearchResult[]>();
  for (const item of top)
    groups.set(item.section, [
      ...(groups.get(item.section) ?? []),
      item.result,
    ]);
  return [...groups].map(([value, items]) => ({ value, items }));
}
