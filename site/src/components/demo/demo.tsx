import { Dynamic, type JSX } from "@solidjs/web";
import { Collapsible } from "@werkright/solid-base-ui/collapsible";
import { Menu } from "@werkright/solid-base-ui/menu";
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import { Select } from "@werkright/solid-base-ui/select";
import { Tabs } from "@werkright/solid-base-ui/tabs";
import { createMemo, createSignal, For, Show, type Component } from "solid-js";
import {
  CaretSortIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  GitHubIcon,
} from "@/components/icons/icons";
import { selectAllCode } from "@/components/content/code-block";
import { createCopy } from "@/components/content/copy";
import { GhostButton } from "@/components/content/ghost-button";
import { REPO_URL } from "@/lib/site";

export type DemoFile = { name: string; lines: number; code: () => JSX.Element };
export type DemoVariant = {
  name: string;
  component: Component;
  files: DemoFile[];
  path: string;
};

/** Code blocks shorter than this are shown in full instead of collapsed. */
const COLLAPSE_LINES = 8;

const kebab = (value: string) => value.toLowerCase().replace(/\s+/g, "-");

const LABELS: Record<string, string> = {
  "CSS Modules": "CSS Modules",
  Tailwind: "Tailwind v4",
};

/** Base UI's demo frame: the live demo, then its source with file tabs and a styling method switch. */
export function Demo(props: { name: string; variants: DemoVariant[] }) {
  const [variantName, setVariantName] = createSignal(
    () => props.variants[0].name,
  );
  const [fileName, setFileName] = createSignal(
    () => props.variants[0].files[0].name,
  );
  const [expanded, setExpanded] = createSignal(false);
  const variant = createMemo(
    () =>
      props.variants.find((item) => item.name === variantName()) ??
      props.variants[0],
  );
  const file = createMemo(
    () =>
      variant().files.find((item) => item.name === fileName()) ??
      variant().files[0],
  );
  const clipboard = createCopy();
  const sourceLink = createCopy();
  let codeRoot: HTMLDivElement | undefined;
  let collapseVisual: HTMLSpanElement | undefined;

  const selectVariant = (name: string) => {
    setVariantName(name);
    setFileName(
      props.variants.find((item) => item.name === name)?.files[0].name ??
        "index.tsx",
    );
    setExpanded(true);
  };

  const onOpenChange = (open: boolean) => {
    // Collapsing a long block keeps the toggle where it was on screen.
    if (!open && collapseVisual) {
      const before = collapseVisual.getBoundingClientRect().top;
      setExpanded(false);
      queueMicrotask(() => {
        const after = collapseVisual?.getBoundingClientRect().top ?? before;
        if (after < 0)
          window.scrollBy({ top: after - before, behavior: "instant" });
      });
      return;
    }
    setExpanded(open);
  };

  const githubUrl = () =>
    `${REPO_URL}/tree/main/site/src/demos/${variant().path}`;

  const toolbarActions = () => (
    <>
      <Show when={props.variants.length > 1}>
        <Select.Root
          items={props.variants.map((item) => ({
            value: item.name,
            label: LABELS[item.name] ?? item.name,
          }))}
          value={variantName()}
          onValueChange={(value: string | null) =>
            value && selectVariant(value)
          }
        >
          <Select.Trigger
            data-layout="text"
            class="GhostButton"
            aria-label="Styling method"
          >
            <Select.Value />
            <Select.Icon
              render={(iconProps) => (
                <CaretSortIcon {...iconProps} class="bui-ml--0.5" />
              )}
            />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              align="center"
              sideOffset={7}
              class="SelectPositioner"
            >
              <Select.Popup class="SelectPopup">
                <For each={props.variants}>
                  {(item) => (
                    <Select.Item value={item.name} class="SelectItem">
                      <Select.ItemIndicator
                        class="SelectItemIndicator"
                        render={(indicatorProps) => (
                          <CheckIcon {...indicatorProps} />
                        )}
                      />
                      <Select.ItemText class="SelectItemText">
                        {LABELS[item.name] ?? item.name}
                      </Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </Show>
      <Menu.Root>
        <Menu.Trigger
          render={(triggerProps) => (
            <GhostButton
              {...triggerProps}
              layout="icon"
              aria-label="More actions"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="8" cy="3" r="1.25" />
                <circle cx="8" cy="8" r="1.25" />
                <circle cx="8" cy="13" r="1.25" />
              </svg>
            </GhostButton>
          )}
        />
        <Menu.Portal>
          <Menu.Positioner
            sideOffset={8}
            align="end"
            alignOffset={-5}
            class="MenuPositioner"
          >
            <Menu.Popup class="MenuPopup">
              <Menu.LinkItem
                class="MenuItem"
                href={githubUrl()}
                target="_blank"
                rel="noopener"
              >
                <GitHubIcon />
                View source on GitHub
                <ExternalLinkIcon />
              </Menu.LinkItem>
              <Menu.Item
                class="MenuItem"
                closeOnClick={false}
                onClick={() => sourceLink.copy(githubUrl())}
              >
                {sourceLink.copied() ? <CheckIcon /> : <CopyIcon />}
                Copy link to source
                <span class="sr-only" aria-live="polite">
                  {sourceLink.copied() ? "Link copied" : ""}
                </span>
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </>
  );

  const copyButton = () => (
    <GhostButton
      layout="icon"
      aria-label="Copy code"
      class="DemoCodeBlockCopyButton"
      onClick={() =>
        clipboard.copy(codeRoot?.querySelector("pre code")?.textContent)
      }
    >
      {clipboard.copied() ? <CheckIcon /> : <CopyIcon />}
    </GhostButton>
  );

  const source = () => (
    <div
      class="DemoSourceBrowser"
      ref={(element: HTMLDivElement) => (codeRoot = element)}
    >
      {file().code()}
    </div>
  );

  return (
    <div class="DemoRoot">
      <div class="DemoPlayground">
        <figure
          aria-label="Component demo"
          data-demo={kebab(variant().name)}
          class="DemoPlaygroundInner"
        >
          <Dynamic component={variant().component} />
        </figure>
      </div>
      <Collapsible.Root
        class="DemoCollapsibleRoot"
        open={expanded()}
        onOpenChange={onOpenChange}
      >
        <figure aria-label="Component demo code">
          <div class="DemoToolbar">
            <ScrollArea.Root class="DemoToolbarScrollAreaRoot">
              <ScrollArea.Viewport class="DemoToolbarViewport">
                <Show when={variant().files.length > 1}>
                  <Tabs.Root
                    class="DemoTabsRoot"
                    value={file().name}
                    onValueChange={(value: string) => {
                      setFileName(value);
                      setExpanded(true);
                    }}
                  >
                    <Tabs.List class="DemoTabsList" aria-label="Files">
                      <For each={variant().files}>
                        {(item) => (
                          <Tabs.Tab class="DemoTab" value={item.name}>
                            <span>{item.name}</span>
                          </Tabs.Tab>
                        )}
                      </For>
                    </Tabs.List>
                  </Tabs.Root>
                </Show>
                <div class="DemoToolbarActions DemoToolbarActionsMobile">
                  {toolbarActions()}
                </div>
              </ScrollArea.Viewport>
            </ScrollArea.Root>
            <div class="DemoToolbarActions DemoToolbarActionsDesktop">
              {toolbarActions()}
            </div>
          </div>
          <Show
            when={file().lines >= COLLAPSE_LINES}
            fallback={
              <ScrollArea.Root
                class="DemoCodeBlockRoot"
                tabindex={-1}
                onKeyDown={selectAllCode}
              >
                <ScrollArea.Viewport class="ScrollAreaViewport">
                  {source()}
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar
                  class="ScrollAreaScrollbar"
                  orientation="horizontal"
                >
                  <ScrollArea.Thumb class="ScrollAreaThumb" />
                </ScrollArea.Scrollbar>
                {copyButton()}
              </ScrollArea.Root>
            }
          >
            <div class="DemoCodeBlockCollapsible">
              <ScrollArea.Root
                class="DemoCodeBlockRoot"
                tabindex={-1}
                onKeyDown={selectAllCode}
                data-closed={expanded() ? undefined : ""}
              >
                <ScrollArea.Viewport
                  class="ScrollAreaViewport DemoCodeBlockViewport"
                  aria-hidden={expanded() ? undefined : "true"}
                  data-closed={expanded() ? undefined : ""}
                >
                  {source()}
                </ScrollArea.Viewport>
                <Show when={expanded()}>
                  <ScrollArea.Scrollbar
                    class="ScrollAreaScrollbar"
                    orientation="horizontal"
                  >
                    <ScrollArea.Thumb class="ScrollAreaThumb" />
                  </ScrollArea.Scrollbar>
                </Show>
                {copyButton()}
                <Collapsible.Trigger
                  class="DemoCollapseButton"
                  data-sticky={expanded() ? "" : undefined}
                >
                  <span
                    ref={(element: HTMLSpanElement) =>
                      (collapseVisual = element)
                    }
                    class="DemoCollapseButtonVisual"
                  >
                    {expanded() ? "Hide code" : "Show code"}
                  </span>
                </Collapsible.Trigger>
              </ScrollArea.Root>
            </div>
          </Show>
        </figure>
      </Collapsible.Root>
    </div>
  );
}
