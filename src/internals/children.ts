import type { JSX } from "@solidjs/web";
import { children } from "solid-js";

/**
 * Resolves `props.children` once. A part passes it as an internal prop and omits `children`
 * from the user's props, because renderElement re-reads every merged prop when any attribute
 * changes and a JSX children getter would create new elements on each read.
 */
export const resolveChildren = (props: { children?: JSX.Element }) =>
  children(() => props.children);
