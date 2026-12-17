import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import { For, Show } from "solid-js";
import type { TocItem } from "@/generated/pages";

function List(props: { items: TocItem[] }) {
  return (
    <Show when={props.items.length > 0}>
      <ul class="QuickNavList">
        <For each={props.items}>
          {(item) => (
            <li class="QuickNavItem">
              <a class="QuickNavLink" href={`#${item.id}`}>
                {item.title}
              </a>
              <List items={item.children} />
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

export function QuickNav(props: { title: string; toc: TocItem[] }) {
  return (
    <nav aria-label="On this page" class="QuickNavRoot">
      <div class="QuickNavInner">
        <ScrollArea.Root>
          <ScrollArea.Viewport class="QuickNavViewport">
            <header class="bui-sr-only">{props.title}</header>
            <ul class="QuickNavList">
              <li class="QuickNavItem">
                <a class="QuickNavLink" href="#">
                  (Top)
                </a>
              </li>
              <For each={props.toc}>
                {(item) => (
                  <li class="QuickNavItem">
                    <a class="QuickNavLink" href={`#${item.id}`}>
                      {item.title}
                    </a>
                    <List items={item.children} />
                  </li>
                )}
              </For>
            </ul>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar
            class="QuickNavScrollbar"
            orientation="vertical"
          >
            <ScrollArea.Thumb class="QuickNavScrollbarThumb" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>
      </div>
    </nav>
  );
}
