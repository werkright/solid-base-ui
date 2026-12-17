import { common, createStarryNight } from "@wooorm/starry-night";
import sourceTsx from "@wooorm/starry-night/source.tsx";
import type { Element, ElementContent, Root, Text } from "hast";

const starryNight = await createStarryNight([...common, sourceTsx]);

const SCOPES: Record<string, string> = {
  tsx: "source.tsx",
  jsx: "source.tsx",
  ts: "source.ts",
  js: "source.js",
  css: "source.css",
  sh: "source.shell",
  bash: "source.shell",
  json: "source.json",
};

/** Highlights code into hast spans with the `pl-*` classes Base UI's syntax theme colors. */
export function highlight(code: string, lang: string | undefined): Root {
  const scope = lang ? SCOPES[lang] : undefined;
  if (!scope)
    return { type: "root", children: [{ type: "text", value: code }] };
  return starryNight.highlight(code, scope);
}

/** Splits highlighted code into one `.line` span per line, carrying open spans across line breaks. */
export function toLines(tree: Root): Element[] {
  const lines: ElementContent[][] = [[]];
  const walk = (
    nodes: ElementContent[],
    wrap: (child: ElementContent[]) => ElementContent[],
  ) => {
    for (const node of nodes) {
      if (node.type === "text") {
        const parts = node.value.split("\n");
        parts.forEach((part, index) => {
          if (index > 0) lines.push([]);
          if (part)
            lines[lines.length - 1].push(
              ...wrap([{ type: "text", value: part }]),
            );
        });
      } else if (node.type === "element") {
        walk(node.children, (child) => wrap([{ ...node, children: child }]));
      }
    }
  };
  walk(
    tree.children.filter(
      (node): node is ElementContent => node.type !== "doctype",
    ),
    (child) => child,
  );
  if (lines.length > 1 && lines[lines.length - 1].length === 0) lines.pop();
  return lines.map((children, index) => ({
    type: "element",
    tagName: "span",
    properties: { className: ["line"], dataLn: String(index + 1) },
    children: mergeAdjacent(children),
  }));
}

/** Joins sibling spans with the same classes that line splitting produced. */
function mergeAdjacent(nodes: ElementContent[]): ElementContent[] {
  const out: ElementContent[] = [];
  for (const node of nodes) {
    const last = out[out.length - 1];
    if (
      last?.type === "element" &&
      node.type === "element" &&
      String(last.properties.className) === String(node.properties.className)
    ) {
      last.children = mergeAdjacent([...last.children, ...node.children]);
    } else if (last?.type === "text" && node.type === "text") {
      out[out.length - 1] = {
        type: "text",
        value: last.value + node.value,
      } satisfies Text;
    } else {
      out.push(node);
    }
  }
  return out;
}

/** The `<pre>` Base UI renders for a code block, lines inside one focus frame. */
export function codeBlock(
  code: string,
  lang: string | undefined,
  preClass: string[],
): Element {
  const lines = toLines(highlight(code.replace(/\n$/, ""), lang));
  // Like Base UI, an empty line holds its own line break so it keeps its height and copies right.
  const withBreaks: ElementContent[] = [];
  lines.forEach((line, index) => {
    const previous = lines[index - 1];
    if (previous && previous.children.length > 0)
      withBreaks.push({ type: "text", value: "\n" });
    if (line.children.length === 0 && index < lines.length - 1)
      line.children.push({ type: "text", value: "\n" });
    withBreaks.push(line);
  });
  return {
    type: "element",
    tagName: "pre",
    properties: { className: preClass, spellCheck: "false" },
    children: [
      {
        type: "element",
        tagName: "code",
        properties: {
          className: [`language-${lang ?? "text"}`],
          dataTotalLines: String(lines.length),
        },
        children: [
          {
            type: "element",
            tagName: "span",
            properties: {
              className: ["frame"],
              dataLined: "",
              dataFrameType: "focus",
            },
            children: withBreaks,
          },
        ],
      },
    ],
  };
}

/** Inline code highlighted as TSX, like Base UI's `language-tsx` inline code. */
export function inlineCode(code: string, className: string[]): Element {
  const tree = highlight(code, "tsx");
  return {
    type: "element",
    tagName: "code",
    properties: { className, dataInline: "" },
    children: tree.children.filter(
      (node): node is ElementContent => node.type !== "doctype",
    ),
  };
}
