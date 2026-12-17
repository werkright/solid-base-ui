import GithubSlugger from "github-slugger";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import { toString } from "hast-util-to-string";
import type { Heading, Paragraph, Root as MdRoot } from "mdast";
import { toString as mdToString } from "mdast-util-to-string";
import { posix } from "node:path";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { codeBlock, inlineCode } from "./highlight.ts";
import { toJsx, type RawJsx } from "./jsx.ts";

export const REPO = "https://github.com/werkright/solid-base-ui";

export type TocItem = { id: string; title: string; children: TocItem[] };

export type DemoFile = { name: string; code: string; lang: string };
export type DemoVariant = {
  name: string;
  importPath: string;
  path: string;
  files: DemoFile[];
};
export type DemoDefinition = { name: string; variants: DemoVariant[] };

export type PageInput = {
  markdown: string;
  /** Path of the file inside docs/, such as `components/popover.md`. */
  file: string;
  /** Source folder for the "View source" link, such as `src/popover`. */
  source?: string;
  demos: DemoDefinition[];
  /** Maps a docs file path to its site URL. */
  resolveDoc: (file: string) => string | undefined;
};

export type PageOutput = {
  title: string;
  description: string;
  toc: TocItem[];
  headings: Array<{ id: string; title: string }>;
  source: string;
  demosUsed: string[];
  /** Sections that still show code blocks after their live demo. */
  leftover: string[];
};

const ATTRIBUTION = /^Adapted from the Base UI documentation/;

type Node = ElementContent;

const el = (
  tagName: string,
  className: string[] | undefined,
  children: Node[],
  extra: Element["properties"] = {},
): Element => ({
  type: "element",
  tagName,
  properties: { ...(className ? { className } : {}), ...extra },
  children,
});

const raw = (value: string): RawJsx => ({ type: "raw", value });

const wrapRaw = (tag: string, attrs: string, children: Node[]) =>
  raw(`<${tag}${attrs}>${toJsx(children, tag)}</${tag}>`);

function mdToHast(tree: MdRoot): HastRoot {
  const processor = unified().use(remarkRehype);
  return processor.runSync(tree);
}

const text = (node: Heading | Paragraph) => mdToString(node);

const classNames = (css: string) =>
  new Set([...css.matchAll(/\.([A-Za-z][\w-]*)/g)].map((match) => match[1]));

/** Whether every class of a CSS code block is also styled by one of the demo's CSS files. */
function coveredBy(demo: DemoDefinition, jsx: string) {
  const css = JSON.parse(
    `[${[...jsx.matchAll(/\{("(?:[^"\\]|\\.)*")\}/g)].map((match) => match[1]).join(",")}]`,
  ).join("");
  const own = classNames(css);
  const demoCss = classNames(
    demo.variants
      .flatMap((variant) =>
        variant.files
          .filter((file) => file.lang === "css")
          .map((file) => file.code),
      )
      .join("\n"),
  );
  return own.size > 0 && [...own].every((name) => demoCss.has(name));
}

const cells = (row: Element) =>
  row.children.filter(
    (child): child is Element =>
      child.type === "element" &&
      (child.tagName === "td" || child.tagName === "th"),
  );

const rows = (table: Element, section: string) =>
  table.children
    .filter(
      (child): child is Element =>
        child.type === "element" && child.tagName === section,
    )
    .flatMap((group) =>
      group.children.filter(
        (child): child is Element =>
          child.type === "element" && child.tagName === "tr",
      ),
    );

export function renderPage(input: PageInput): PageOutput {
  const processor = unified().use(remarkParse).use(remarkGfm);
  // remark-gfm only extends the parser, so the parsed tree is final, no transform pass to run.
  const tree: MdRoot = processor.parse(input.markdown);

  let title = "";
  let descriptionNode: Paragraph | undefined;
  const h1 = tree.children.findIndex(
    (node) => node.type === "heading" && node.depth === 1,
  );
  if (h1 !== -1) {
    const heading = tree.children[h1];
    if (heading.type === "heading") title = text(heading);
    const next = tree.children[h1 + 1];
    if (next?.type === "paragraph") {
      descriptionNode = next;
      tree.children.splice(h1, 2);
    } else {
      tree.children.splice(h1, 1);
    }
  }
  const last = tree.children[tree.children.length - 1];
  if (last?.type === "paragraph" && ATTRIBUTION.test(text(last)))
    tree.children.pop();

  const hast = mdToHast(tree);
  const slugger = new GithubSlugger();
  const toc: TocItem[] = [];
  const headings: Array<{ id: string; title: string }> = [];
  const pageKey = title.replace(/[^A-Za-z0-9]/g, "");
  let part = "";

  const resolveHref = (href: string) => {
    if (/^[a-z]+:/.test(href) || href.startsWith("#")) return href;
    const [path, hash] = href.split("#");
    const target = posix.normalize(posix.join(posix.dirname(input.file), path));
    if (target.endsWith(".md")) {
      const url = input.resolveDoc(target);
      if (url) return url + (hash ? `#${hash}` : "");
    }
    return `${REPO}/blob/main/${posix.normalize(posix.join("docs", target))}`;
  };

  /** Transforms phrasing content: links, inline code, emphasis. */
  const inline = (nodes: ElementContent[], codeClass: string[]): Node[] =>
    nodes.map((node): Node => {
      if (node.type !== "element") return node;
      if (node.tagName === "code") return inlineCode(toString(node), codeClass);
      if (node.tagName === "a") {
        const href = resolveHref(String(node.properties.href ?? ""));
        return el("a", ["Link"], inline(node.children, codeClass), { href });
      }
      if (node.tagName === "em")
        return el("em", ["MdEm"], inline(node.children, codeClass));
      return { ...node, children: inline(node.children, codeClass) };
    });

  const prose = (nodes: ElementContent[]) =>
    inline(nodes, ["Code", "MdCode", "language-tsx"]);
  const tableInline = (nodes: ElementContent[]) =>
    inline(nodes, ["Code", "TableCode", "language-tsx"]);

  let sectionTitle = title;
  const codeBlocksInSection = new Map<string, number>();

  const renderCode = (pre: Element): RawJsx => {
    const code = pre.children.find(
      (child): child is Element =>
        child.type === "element" && child.tagName === "code",
    );
    const className = code?.properties.className;
    const lang = (Array.isArray(className) ? className.map(String) : [])
      .find((name) => name.startsWith("language-"))
      ?.slice(9);
    const count = (codeBlocksInSection.get(sectionTitle) ?? 0) + 1;
    codeBlocksInSection.set(sectionTitle, count);
    const label =
      lang === "css"
        ? `${sectionTitle} CSS`
        : lang === "sh"
          ? "Terminal"
          : sectionTitle;
    const preNode = codeBlock(toString(code ?? pre), lang, [
      "CodeBlockPreInline",
      "CodeBlockPre",
    ]);
    return raw(
      `<CodeBlock title={${JSON.stringify(label)}}>${toJsx([preNode], "figure")}</CodeBlock>`,
    );
  };

  const renderTable = (table: Element): Node => {
    const head = rows(table, "thead")[0];
    const body = rows(table, "tbody");
    const header = head ? cells(head).map((cell) => toString(cell).trim()) : [];
    const typeIndex = header.indexOf("Type");
    const defaultIndex = header.indexOf("Default");
    const descriptionIndex = header.indexOf("Description");
    const isProps =
      ["Prop", "Option", "Parameter", "Member"].includes(header[0]) &&
      typeIndex !== -1;
    const isReference =
      /^(Attribute|Data attribute|Variable|CSS variable|Prop|Option|Parameter|Member)$/.test(
        header[0] ?? "",
      );

    if (isProps) {
      const kind = header[0];
      const items = body.map((row) => {
        const values = cells(row);
        const name = toString(values[0]).trim();
        const id = `${pageKey}${part}-${name}`;
        const type = values[typeIndex];
        const fallback = defaultIndex === -1 ? undefined : values[defaultIndex];
        const defaultText = fallback ? toString(fallback).trim() : "";
        const hasDefault = defaultText !== "" && defaultText !== "-";
        const description =
          descriptionIndex === -1 ? [] : values[descriptionIndex].children;
        const typeText = toString(type).trim();
        const nameCode = el(
          "code",
          ["Code", "TableCode", "bui-ws-nw", "RefName"],
          [{ type: "text", value: name }],
        );
        const typeCell = typeText ? tableInline(type.children) : [];
        const defaultCell = hasDefault
          ? tableInline(fallback?.children ?? [])
          : [
              el(
                "code",
                ["Code", "TableCode", "RefNullish"],
                [{ type: "text", value: "—" }],
              ),
            ];
        const scroll = (className: string, children: Node[]) =>
          wrapRaw("span", ` class="AccordionScrollable ${className}"`, [
            wrapRaw("span", ` class="AccordionScrollableInner"`, children),
          ]);
        const summary = wrapRaw(
          "summary",
          ` id=${JSON.stringify(id)} class="AccordionTrigger ReferenceTrigger" aria-label=${JSON.stringify(`${kind}: ${name}`)}`,
          [
            scroll("ReferenceNameCell", [nameCode]),
            scroll("ReferenceTypeCell", typeCell),
            scroll("ReferenceDefaultCell", defaultCell),
            raw(
              `<span class="ReferenceIconWrap"><svg class="AccordionIcon ReferenceIcon" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1 3.5L5 7.5L9 3.5" stroke="currentColor" /></svg></span>`,
            ),
          ],
        );
        const item = (
          term: string,
          separator: boolean,
          children: Node[],
          ddClass = "",
        ) =>
          wrapRaw("div", ` class="DescriptionListItem"`, [
            raw(
              `<dt class="DescriptionTerm${separator ? " separator" : ""}"><div class="DescriptionListInner">${term}</div></dt>`,
            ),
            wrapRaw("dd", ` class="DescriptionListDetails${ddClass}"`, [
              wrapRaw("div", ` class="DescriptionListInner"`, children),
            ]),
          ]);
        const typeBlock = typeText
          ? [
              wrapRaw("figure", ` class="CodeBlockRoot"`, [
                wrapRaw("div", ` class="CodeBlockPreContainer"`, [
                  wrapRaw("div", ` class="CodeBlockViewport"`, [
                    codeBlock(typeText.replace(/^`|`$/g, ""), "ts", [
                      "CodeBlockPreInline",
                    ]),
                  ]),
                ]),
              ]),
            ]
          : [];
        const panel = wrapRaw("div", ` class="AccordionPanel"`, [
          wrapRaw("div", ` class="AccordionContent"`, [
            wrapRaw(
              "dl",
              ` class="DescriptionList ReferenceContent" aria-label="Info"`,
              [
                item("Name", false, [
                  el(
                    "a",
                    ["Link"],
                    [
                      el(
                        "code",
                        ["Code", "TableCode", "RefLink"],
                        [{ type: "text", value: name }],
                      ),
                    ],
                    { href: `#${id}` },
                  ),
                ]),
                ...(description.length
                  ? [
                      item(
                        "Description",
                        true,
                        [el("p", ["MdP"], tableInline(description))],
                        " ReferenceDescription",
                      ),
                    ]
                  : []),
                ...(typeText ? [item("Type", true, typeBlock)] : []),
                ...(hasDefault ? [item("Default", true, defaultCell)] : []),
              ],
            ),
          ]),
        ]);
        return wrapRaw("details", ` class="AccordionItem"`, [summary, panel]);
      });
      const headerCell = (label: string, className = "") =>
        raw(
          `<div class="AccordionHeaderCell${className}"><span class="AccordionHeaderCellInner">${label}</span></div>`,
        );
      return wrapRaw(
        "section",
        ` class="AccordionRoot ReferenceAccordionRoot MdReferenceBlock" aria-label=${JSON.stringify(`${part || title} ${kind.toLowerCase()} table`)}`,
        [
          wrapRaw(
            "div",
            ` class="AccordionHeaderRow ReferenceHeaderRow" aria-hidden="true"`,
            [
              headerCell(kind),
              headerCell("Type", " ReferenceHeaderTypeCell"),
              headerCell("Default", " ReferenceHeaderDefaultCell"),
              headerCell("", " ReferenceHeaderIconCell"),
            ],
          ),
          ...items,
        ],
      );
    }

    const headRow = wrapRaw(
      "tr",
      ` class="TableRow"`,
      header.map((label, index) =>
        wrapRaw(
          "th",
          ` scope="col" class="TableColumnHeader${isReference && index === 0 ? " ReferenceWideNameColumn" : ""}"`,
          [
            wrapRaw(
              "div",
              ` class="TableCellInner"`,
              tableInline(head ? cells(head)[index].children : []),
            ),
          ],
        ),
      ),
    );
    const bodyRows = body.map((row) =>
      wrapRaw(
        "tr",
        ` class="TableRow"`,
        cells(row).map((cell, index) => {
          const content =
            isReference && index === 0
              ? [
                  el(
                    "code",
                    ["Code", "TableCode", "bui-ws-nw", "RefName"],
                    [{ type: "text", value: toString(cell).trim() }],
                  ),
                ]
              : tableInline(cell.children);
          return index === 0
            ? wrapRaw("th", ` scope="row" class="TableCell"`, [
                wrapRaw("div", ` class="TableCellInner"`, content),
              ])
            : wrapRaw("td", ` class="TableCell"`, [
                wrapRaw("div", ` class="TableCellInner"`, content),
              ]);
        }),
      ),
    );
    return wrapRaw(
      "div",
      ` class="TableRoot${isReference ? " ReferenceTableRoot" : ""} MdTable"`,
      [
        wrapRaw("table", ` class="TableRootTable"`, [
          wrapRaw("thead", ` class="TableHead"`, [headRow]),
          wrapRaw("tbody", ` class="TableBody"`, bodyRows),
        ]),
      ],
    );
  };

  const block = (node: ElementContent): Node => {
    if (node.type !== "element") return node;
    switch (node.tagName) {
      case "h2":
      case "h3":
      case "h4":
      case "h5":
      case "h6": {
        const headingText = toString(node);
        const id = slugger.slug(headingText);
        const level = Number(node.tagName[1]);
        if (level === 2 && headingText !== "API reference") part = "";
        if (level === 3) part = headingText.replace(/[^A-Za-z0-9]/g, "");
        sectionTitle = headingText;
        headings.push({ id, title: headingText });
        if (level === 2) toc.push({ id, title: headingText, children: [] });
        if (level === 3) {
          const parent = toc[toc.length - 1];
          if (parent)
            parent.children.push({ id, title: headingText, children: [] });
          else toc.push({ id, title: headingText, children: [] });
        }
        const children = prose(node.children);
        const content =
          level <= 3
            ? [el("a", ["HeadingLink"], children, { href: `#${id}` })]
            : children;
        return el(node.tagName, [`Md${node.tagName.toUpperCase()}`], content, {
          id,
        });
      }
      case "p":
        return el("p", ["MdP"], prose(node.children));
      case "ul":
      case "ol":
        return el(
          node.tagName,
          [node.tagName === "ul" ? "MdUl" : "MdOl"],
          node.children.map(block),
        );
      case "li":
        return el(
          "li",
          ["MdListItem"],
          node.children.flatMap((child) =>
            child.type === "element" &&
            ["p", "ul", "ol", "pre", "table", "blockquote"].includes(
              child.tagName,
            )
              ? [block(child)]
              : prose([child]),
          ),
        );
      case "pre":
        return renderCode(node);
      case "table":
        return renderTable(node);
      case "blockquote":
        return el("blockquote", ["MdBlockquote"], node.children.map(block));
      case "hr":
        return el("hr", ["MdHr"], []);
      default:
        return { ...node, children: prose(node.children) };
    }
  };

  const body: Node[] = hast.children
    .filter(
      (node): node is ElementContent =>
        node.type === "element" ||
        (node.type === "text" && node.value.trim() !== ""),
    )
    .map(block);

  // Place demos: the hero after the subtitle, every other demo in place of the first code group of its section.
  const demosUsed: string[] = [];
  const demoJsx = (demo: DemoDefinition) => {
    demosUsed.push(demo.name);
    const variants = demo.variants
      .map((variant) => {
        const files = variant.files
          .map((file) => {
            const pre = codeBlock(file.code, file.lang, []);
            const lines = file.code.replace(/\n$/, "").split("\n").length;
            return `{ name: ${JSON.stringify(file.name)}, lines: ${lines}, code: () => ${toJsx([pre], "div")} }`;
          })
          .join(", ");
        return `{ name: ${JSON.stringify(variant.name)}, component: ${variant.importPath}, path: ${JSON.stringify(variant.path)}, files: [${files}] }`;
      })
      .join(", ");
    return raw(
      `<Demo name=${JSON.stringify(demo.name)} variants={[${variants}]} />`,
    );
  };
  const demosBySlug = new Map(input.demos.map((demo) => [demo.name, demo]));
  const hero = demosBySlug.get("hero");
  const out: Node[] = [];
  const leftover: string[] = [];
  let section = "";
  let pending: DemoDefinition | undefined;
  let placed = false;
  let placedDemo: DemoDefinition | undefined;
  const isCode = (node: Node) =>
    node.type === "raw" && node.value.startsWith("<CodeBlock");
  for (let index = 0; index < body.length; index++) {
    const node = body[index];
    const id =
      node.type === "element" && /^h[2-6]$/.test(node.tagName)
        ? String(node.properties.id)
        : undefined;
    if (id !== undefined) {
      if (pending && pending !== hero) out.push(demoJsx(pending));
      section = id;
      pending = demosBySlug.get(id);
      placed = false;
      placedDemo = undefined;
      out.push(node);
      continue;
    }
    if (pending && isCode(node)) {
      // A "Hero" section repeats the code of the demo already shown at the top of the page.
      if (pending !== hero) out.push(demoJsx(pending));
      placedDemo = pending;
      pending = undefined;
      placed = true;
      while (index + 1 < body.length && isCode(body[index + 1])) index++;
      continue;
    }
    if (placed && isCode(node)) {
      // A CSS block whose classes the demo's CSS Modules tab already defines would repeat it.
      if (
        placedDemo &&
        node.type === "raw" &&
        node.value.includes('class="language-css"') &&
        coveredBy(placedDemo, node.value)
      )
        continue;
      leftover.push(section);
    }
    out.push(node);
  }
  if (pending && pending !== hero) out.push(demoJsx(pending));

  const description = descriptionNode ? text(descriptionNode) : "";
  const descriptionHast = descriptionNode
    ? mdToHast({ type: "root", children: [descriptionNode] })
    : undefined;
  const descriptionChildren =
    descriptionHast?.children[0]?.type === "element"
      ? prose(descriptionHast.children[0].children)
      : [];
  const markdownUrl = `/${input.file}`;
  const subtitleLinks = [
    `<a href=${JSON.stringify(markdownUrl)} class="SubtitleLink" aria-label="View markdown source" rel="alternate" type="text/markdown"><span class="SubtitleLinkText"><MarkdownIcon />{"View as Markdown"}</span></a>`,
    input.source
      ? `<a href=${JSON.stringify(`${REPO}/tree/main/${input.source}`)} class="SubtitleLink" aria-label="View source on GitHub" target="_blank" rel="noopener noreferrer"><span class="SubtitleLinkText"><GitHubIcon />{"View source"}</span></a>`
      : "",
  ].join("");

  const jsx = [
    `<h1 class="MdH1" id=${JSON.stringify(slugger.slug(title))}>{${JSON.stringify(title)}}</h1>`,
    descriptionNode
      ? `<div class="Subtitle"><p>${toJsx(descriptionChildren, "p")}</p><div class="SubtitleLinks">${subtitleLinks}</div></div>`
      : "",
    hero ? toJsx([demoJsx(hero)]) : "",
    toJsx(out),
  ].join("\n");

  return {
    title,
    description,
    toc,
    headings,
    source: jsx,
    demosUsed,
    leftover,
  };
}
