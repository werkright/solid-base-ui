import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import { createUniqueId, type ParentProps } from "solid-js";
import { CheckIcon, CopyIcon } from "@/components/icons/icons";
import { createCopy } from "./copy";
import { GhostButton } from "./ghost-button";

/** Ctrl or Cmd + A inside a code block selects only the code. */
export function selectAllCode(
  event: KeyboardEvent & { currentTarget: HTMLElement },
) {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "a" &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault();
    window.getSelection()?.selectAllChildren(event.currentTarget);
  }
}

/** A titled code block with a copy button, Base UI's `CodeBlock.Root` with `Panel` and `Content`. */
export function CodeBlock(props: ParentProps<{ title: string }>) {
  const titleId = createUniqueId();
  const codeId = createUniqueId();
  const clipboard = createCopy();
  return (
    <figure aria-labelledby={titleId} class="CodeBlockRoot MdFigure">
      <div class="CodeBlockPanel">
        <div id={titleId} class="CodeBlockPanelTitle">
          {props.title}
        </div>
        <GhostButton
          layout="icon"
          aria-label="Copy code"
          onClick={() =>
            clipboard.copy(
              document.getElementById(codeId)?.querySelector("pre code")
                ?.textContent,
            )
          }
        >
          <span class="CodeBlockCopyIcon">
            {clipboard.copied() ? <CheckIcon /> : <CopyIcon />}
          </span>
        </GhostButton>
      </div>
      <ScrollArea.Root
        id={codeId}
        class="CodeBlockPreContainer"
        tabindex={-1}
        onKeyDown={selectAllCode}
      >
        <ScrollArea.Viewport class="ScrollAreaViewport CodeBlockViewport">
          {props.children}
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar
          class="ScrollAreaScrollbar"
          orientation="horizontal"
        >
          <ScrollArea.Thumb class="ScrollAreaThumb" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </figure>
  );
}
