import { children, merge } from "solid-js";
import type { JSX } from "@solidjs/web";

/**
 * renderElement looks children up through a merge whose function sources also carry the state
 * attributes, so every state change re-reads `props.children` and re-creates the child nodes.
 * Resolving them once in a memo keeps the nodes (and their focus) stable.
 */
export function stableChildren<P extends { children?: JSX.Element }>(props: P) {
  const resolved = children(() => props.children);
  return merge(props, {
    get children(): JSX.Element {
      return resolved();
    },
  });
}
