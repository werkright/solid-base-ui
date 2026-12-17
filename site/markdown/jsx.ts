import type { ElementContent, Properties, RootContent } from "hast";
import type { Raw } from "mdast-util-to-hast";

/** A node that is already JSX source, such as a component call. */
export type RawJsx = Raw;

const BLOCK_PARENTS = new Set([
  "root",
  "ul",
  "ol",
  "table",
  "thead",
  "tbody",
  "tr",
  "section",
  "dl",
  "details",
]);

function attributeName(name: string) {
  if (name === "className") return "class";
  if (name === "htmlFor") return "for";
  if (/^(data|aria)[A-Z]/.test(name))
    return name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  return name.toLowerCase();
}

export function attributes(properties: Properties | undefined) {
  if (!properties) return "";
  let out = "";
  for (const [name, value] of Object.entries(properties)) {
    if (value === false || value === null || value === undefined) continue;
    const attr = attributeName(name);
    if (value === true) {
      out += ` ${attr}`;
      continue;
    }
    const text = Array.isArray(value) ? value.join(" ") : String(value);
    out += ` ${attr}=${JSON.stringify(text)}`;
  }
  return out;
}

/** Serializes hast to JSX that Solid's compiler turns into static templates. */
export function toJsx(
  nodes: Array<RootContent | ElementContent>,
  parent = "root",
): string {
  let out = "";
  for (const node of nodes) {
    if (node.type === "raw") {
      out += node.value;
    } else if (node.type === "text") {
      if (BLOCK_PARENTS.has(parent) && !node.value.trim()) continue;
      out += `{${JSON.stringify(node.value)}}`;
    } else if (node.type === "element") {
      const attrs = attributes(node.properties);
      if (node.children.length === 0) {
        out += `<${node.tagName}${attrs} />`;
      } else {
        out += `<${node.tagName}${attrs}>${toJsx(node.children, node.tagName)}</${node.tagName}>`;
      }
    }
  }
  return out;
}
