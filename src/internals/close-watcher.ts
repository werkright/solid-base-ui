/** What the library uses of the platform's CloseWatcher, TypeScript's DOM lib lacks it. */
export type CloseWatcherLike = EventTarget & { destroy(): void };

/** The fallback's watchers, only the newest one hears Escape, as in the platform's own. */
const watching: EscapeWatcher[] = [];

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
    return;
  const newest = watching.at(-1);
  if (!newest) return;
  // Else a modal dialog around the popup would close with it.
  event.preventDefault();
  newest.destroy();
  newest.dispatchEvent(new Event("close"));
}

class EscapeWatcher extends EventTarget {
  constructor() {
    super();
    if (watching.length === 0) window.addEventListener("keydown", onKeyDown);
    watching.push(this);
  }
  destroy() {
    const at = watching.indexOf(this);
    if (at === -1) return;
    watching.splice(at, 1);
    if (watching.length === 0) window.removeEventListener("keydown", onKeyDown);
  }
}

/**
 * CloseWatcher ships in Chrome 126, Firefox 149 and Safari 27.3. Without it every popup would throw while it
 * opens, so older browsers get the Escape key alone.
 */
export function closeWatcher(): CloseWatcherLike {
  const Native = Reflect.get(globalThis, "CloseWatcher");
  return Native ? new Native() : new EscapeWatcher();
}
