import { createSignal, onCleanup } from "solid-js";

/** Copies text and reports `copied` for two seconds, like Base UI's copy buttons. */
export function createCopy() {
  const [copied, setCopied] = createSignal(false);
  let timeout: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timeout));
  const copy = async (text: string | null | undefined) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    clearTimeout(timeout);
    timeout = setTimeout(() => setCopied(false), 2000);
  };
  return { copied, copy };
}
