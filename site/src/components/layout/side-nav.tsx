import { useLocation } from "@solidjs/router";
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import { createEffect, For } from "solid-js";
import { version } from "../../../../package.json";
import { GitHubIcon, NpmIcon } from "@/components/icons/icons";
import { nav } from "@/generated/nav";
import { NPM_URL, REPO_URL } from "@/lib/site";

export function SideNav() {
  const location = useLocation();
  let viewport: HTMLDivElement | undefined;
  // Keeps the active link in view when the page changes, like Base UI's sidebar.
  createEffect(
    () => location.pathname,
    () => {
      const active = viewport?.querySelector<HTMLElement>("[data-active]");
      if (!viewport || !active) return;
      const top = active.offsetTop;
      if (
        top < viewport.scrollTop ||
        top > viewport.scrollTop + viewport.clientHeight - 48
      ) {
        viewport.scrollTop = top - 48;
      }
    },
  );
  return (
    <nav aria-label="Main navigation" class="SideNavRoot">
      <ScrollArea.Root>
        <ScrollArea.Viewport
          class="SideNavViewport"
          data-side-nav-viewport=""
          ref={(element: HTMLDivElement) => {
            viewport = element;
          }}
        >
          <For each={nav}>
            {(section) => (
              <div class="SideNavSection">
                <div class="SideNavHeading">{section.name}</div>
                <ul class="SideNavList">
                  <For each={section.pages}>
                    {(page) => (
                      <li class="SideNavItem">
                        <a
                          class="SideNavLink"
                          href={page.href}
                          data-active={
                            location.pathname === page.href ? "" : undefined
                          }
                          aria-current={
                            location.pathname === page.href ? "page" : undefined
                          }
                        >
                          {page.title}
                        </a>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            )}
          </For>
          <hr class="SideNavSeparator" />
          <div class="SideNavSection">
            <ul class="SideNavList">
              <li class="SideNavItem">
                <a class="SideNavLink" href={REPO_URL}>
                  <div class="SideNavLinkIconContainer">
                    <GitHubIcon />
                    GitHub
                  </div>
                </a>
              </li>
              <li class="SideNavItem">
                <a class="SideNavLink" href={NPM_URL}>
                  <div class="SideNavLinkIconContainer">
                    <NpmIcon />
                    <span>
                      npm
                      <span class="SideNavVersion">{version}</span>
                    </span>
                  </div>
                </a>
              </li>
            </ul>
          </div>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar class="SideNavScrollbar" orientation="vertical">
          <ScrollArea.Thumb class="SideNavScrollbarThumb" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </nav>
  );
}
