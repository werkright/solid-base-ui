import { createEffect, createSignal } from "solid-js";
import type { TransitionStatus } from "./render";

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export async function animationsFinished(element: Element) {
  await nextFrame();
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => {})),
  );
}

/**
 * Base UI's useTransitionStatus for an element that shows and hides: `starting` for the first
 * frame after it shows, `ending` until its exit animations finish, then unmounted.
 */
export function createTransitionStatus(
  open: () => boolean,
  element: () => Element | undefined,
) {
  let derived = false;
  let token = 0;
  // Derived in the same flush as `open`, stays mounted after a close until animations end.
  const [mounted, setMounted] = createSignal<boolean>(
    (previous) => open() || (previous ?? false),
  );
  const [status, setStatus] = createSignal<TransitionStatus>(() => {
    const isOpen = open();
    if (!derived) return void (derived = true);
    return isOpen ? "starting" : "ending";
  });
  createEffect(
    () => open(),
    (isOpen, wasOpen) => {
      if (wasOpen === undefined) return;
      const current = ++token;
      requestAnimationFrame(() => {
        if (current !== token) return;
        if (isOpen) return setStatus(undefined);
        const target = element();
        const finish = () => {
          if (current !== token) return;
          setMounted(false);
          setStatus(undefined);
        };
        if (!target) return finish();
        void animationsFinished(target).then(finish);
      });
    },
  );
  return { mounted, status };
}
