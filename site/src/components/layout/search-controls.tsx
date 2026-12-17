import { useNavigate } from "@solidjs/router";
import { Autocomplete } from "@werkright/solid-base-ui/autocomplete";
import { Dialog } from "@werkright/solid-base-ui/dialog";
import { Drawer } from "@werkright/solid-base-ui/drawer";
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import {
  createMemo,
  createSignal,
  For,
  onSettled,
  Show,
  type ParentProps,
} from "solid-js";
import { version } from "../../../../package.json";
import { MagnifyingGlassIcon } from "@/components/icons/icons";
import { nav } from "@/generated/nav";
import { NPM_URL, REPO_URL } from "@/lib/site";
import { search, type SearchGroup, type SearchResult } from "./search";

const isMac = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

function SearchDialog(
  props: ParentProps<{ open: boolean; onOpenChange: (open: boolean) => void }>,
) {
  const navigate = useNavigate();
  const [query, setQuery] = createSignal("");
  const groups = createMemo(() => search(query()));
  let highlighted: SearchResult | undefined;
  let input: HTMLInputElement | undefined;

  const go = (result: SearchResult | undefined) => {
    if (!result) return;
    props.onOpenChange(false);
    navigate(result.href);
  };

  return (
    <Dialog.Root
      open={props.open}
      onOpenChange={(open: boolean) => props.onOpenChange(open)}
      onOpenChangeComplete={(open: boolean) => {
        if (!open) setQuery("");
      }}
    >
      {props.children}
      <Dialog.Portal>
        <Dialog.Backdrop class="SearchBackdrop" />
        <Dialog.Viewport class="SearchViewport">
          <Dialog.Popup class="SearchPopup" initialFocus={() => input ?? true}>
            <Dialog.Title class="bui-sr-only">
              Search documentation
            </Dialog.Title>
            <Autocomplete.Root
              open
              inline
              items={groups()}
              filter={null}
              autoHighlight="always"
              keepHighlight
              itemToStringValue={(item: SearchResult) => item.title}
              onValueChange={(value: string) => setQuery(value)}
              onOpenChange={(
                open: boolean,
                details: Autocomplete.Root.ChangeEventDetails,
              ) => {
                if (!open && details.reason === "escape-key")
                  props.onOpenChange(false);
              }}
              onItemHighlighted={(item: SearchResult | undefined) => {
                highlighted = item;
              }}
            >
              <div class="SearchHead">
                <div class="SearchInputRoot">
                  <MagnifyingGlassIcon class="SearchInputIcon" />
                  <Autocomplete.Input
                    ref={(element: HTMLInputElement) => (input = element)}
                    aria-label="Search"
                    placeholder="Search"
                    class="SearchInput"
                    onKeyDown={(event: KeyboardEvent) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        go(highlighted);
                      }
                    }}
                  />
                </div>
              </div>
              <div class="SearchBody">
                <ScrollArea.Root class="SearchScrollAreaRoot">
                  <ScrollArea.Viewport class="SearchScrollAreaViewport">
                    <ScrollArea.Content class="SearchContent">
                      <Show when={groups().length === 0}>
                        <div class="SearchEmptyState">No results found.</div>
                      </Show>
                      <Autocomplete.List class="SearchList">
                        {(group: SearchGroup) => (
                          <Autocomplete.Group
                            items={group.items}
                            class="SearchGroup"
                          >
                            <Autocomplete.GroupLabel class="SearchGroupLabel">
                              {group.value}
                            </Autocomplete.GroupLabel>
                            <Autocomplete.Collection>
                              {(result: SearchResult) => (
                                <Autocomplete.Item
                                  value={result}
                                  class="SearchOptionItem"
                                  onClick={(event: MouseEvent) => {
                                    event.preventDefault();
                                    go(result);
                                  }}
                                >
                                  <span class="SearchBreadcrumbPart">
                                    {result.title}
                                  </span>
                                  <Show when={result.heading}>
                                    <span class="SearchBreadcrumbSeparator">
                                      {" "}
                                      /{" "}
                                    </span>
                                    <span>{result.heading}</span>
                                  </Show>
                                </Autocomplete.Item>
                              )}
                            </Autocomplete.Collection>
                          </Autocomplete.Group>
                        )}
                      </Autocomplete.List>
                    </ScrollArea.Content>
                  </ScrollArea.Viewport>
                  <ScrollArea.Scrollbar class="SearchScrollbar">
                    <ScrollArea.Thumb class="SearchScrollbarThumb" />
                  </ScrollArea.Scrollbar>
                </ScrollArea.Root>
              </div>
              <div class="SearchFooter">
                <div class="SearchFooterHint">
                  <kbd aria-label="Enter" class="SearchFooterEnter">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      aria-hidden="true"
                    >
                      <path d="M20 4v7a4 4 0 0 1-4 4H4" />
                      <path d="m9 10-5 5 5 5" />
                    </svg>
                  </kbd>
                  <span>Go to page</span>
                </div>
              </div>
            </Autocomplete.Root>
            <Dialog.Close class="SearchClose">Close</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function MobileNav(
  props: ParentProps<{ open: boolean; onOpenChange: (open: boolean) => void }>,
) {
  const [query, setQuery] = createSignal("");
  const results = createMemo(() => (query().trim() ? search(query()) : []));
  return (
    <Drawer.Root
      open={props.open}
      onOpenChange={(open: boolean) => props.onOpenChange(open)}
      onOpenChangeComplete={(open: boolean) => {
        if (!open) setQuery("");
      }}
    >
      {props.children}
      <Drawer.Portal>
        <Drawer.Backdrop class="MobileNavBackdrop" />
        <Drawer.Viewport class="MobileNavViewport">
          <Drawer.Popup class="MobileNavPopup">
            <Drawer.Title class="bui-sr-only">Docs navigation</Drawer.Title>
            <div class="MobileNavSearchHeader">
              <div class="MobileNavHandle" />
              <div class="MobileNavSearchInputRoot">
                <MagnifyingGlassIcon class="MobileNavSearchIcon" />
                <input
                  class="MobileNavSearchInput"
                  type="search"
                  aria-label="Search"
                  placeholder="Search"
                  value={query()}
                  onInput={(event) => setQuery(event.currentTarget.value)}
                />
              </div>
            </div>
            <Drawer.Content class="MobileNavContent">
              <ScrollArea.Root class="MobileNavScrollAreaRoot">
                <ScrollArea.Viewport class="MobileNavScrollAreaViewport">
                  <ScrollArea.Content class="MobileNavScrollAreaContent">
                    <Show
                      when={query().trim()}
                      fallback={
                        <nav
                          aria-label="Docs navigation"
                          class="MobileNavPanel"
                        >
                          <For each={nav}>
                            {(section) => (
                              <div class="MobileNavSection">
                                <div class="MobileNavHeading">
                                  {section.name}
                                </div>
                                <ul class="MobileNavList">
                                  <For each={section.pages}>
                                    {(page) => (
                                      <li>
                                        <a
                                          class="MobileNavLink"
                                          href={page.href}
                                          onClick={() =>
                                            props.onOpenChange(false)
                                          }
                                        >
                                          <span class="MobileNavLinkText">
                                            {page.title}
                                          </span>
                                        </a>
                                      </li>
                                    )}
                                  </For>
                                </ul>
                              </div>
                            )}
                          </For>
                          <div class="MobileNavSection">
                            <div class="MobileNavHeading">Resources</div>
                            <ul class="MobileNavList">
                              <li>
                                <a class="MobileNavLink" href={NPM_URL}>
                                  <span class="MobileNavResourceRow">
                                    <span class="MobileNavLinkText">
                                      npm package
                                    </span>
                                    <span class="MobileNavVersion">
                                      {version}
                                    </span>
                                  </span>
                                </a>
                              </li>
                              <li>
                                <a class="MobileNavLink" href={REPO_URL}>
                                  <span class="MobileNavLinkText">GitHub</span>
                                </a>
                              </li>
                            </ul>
                          </div>
                        </nav>
                      }
                    >
                      <div class="MobileNavSearchResults">
                        <Show
                          when={results().length > 0}
                          fallback={
                            <div class="MobileNavEmptyState">
                              No results found.
                            </div>
                          }
                        >
                          <For each={results()}>
                            {(group) => (
                              <div class="MobileNavSection">
                                <div class="MobileNavHeading">
                                  {group.value}
                                </div>
                                <ul class="MobileNavSearchList">
                                  <For each={group.items}>
                                    {(result) => (
                                      <li>
                                        <a
                                          class="MobileNavSearchOption"
                                          href={result.href}
                                          onClick={() =>
                                            props.onOpenChange(false)
                                          }
                                        >
                                          <span class="MobileNavSearchBreadcrumbText">
                                            {result.heading
                                              ? `${result.title} / ${result.heading}`
                                              : result.title}
                                          </span>
                                        </a>
                                      </li>
                                    )}
                                  </For>
                                </ul>
                              </div>
                            )}
                          </For>
                        </Show>
                      </div>
                    </Show>
                  </ScrollArea.Content>
                </ScrollArea.Viewport>
                <ScrollArea.Scrollbar class="MobileNavScrollbar">
                  <ScrollArea.Thumb class="MobileNavScrollbarThumb" />
                </ScrollArea.Scrollbar>
              </ScrollArea.Root>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function SearchControls() {
  const [searchOpen, setSearchOpen] = createSignal(false);
  const [navOpen, setNavOpen] = createSignal(false);
  const [mac, setMac] = createSignal(false);
  let desktopTrigger: HTMLButtonElement | undefined;

  const onKeyDown = (event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      !(event.metaKey || event.ctrlKey) ||
      event.key.toLowerCase() !== "k"
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    if (desktopTrigger?.getClientRects().length) setSearchOpen(true);
    else setNavOpen(true);
  };

  onSettled(() => {
    setMac(isMac());
    addEventListener("keydown", onKeyDown, { capture: true });
    return () => removeEventListener("keydown", onKeyDown, { capture: true });
  });

  return (
    <>
      <SearchDialog open={searchOpen()} onOpenChange={setSearchOpen}>
        <Dialog.Trigger
          ref={(element: HTMLButtonElement) => (desktopTrigger = element)}
          class="SearchTrigger HeaderSearchDesktopTrigger"
        >
          Search
          <span class="SearchTriggerShortcut">
            (<kbd>{mac() ? "⌘" : "Ctrl+"}</kbd>
            <kbd>k</kbd>)
          </span>
        </Dialog.Trigger>
      </SearchDialog>
      <MobileNav open={navOpen()} onOpenChange={setNavOpen}>
        <Drawer.Trigger class="SearchTrigger HeaderSearchMobileTrigger">
          <MagnifyingGlassIcon class="MobileNavTriggerIcon" />
          Navigation
        </Drawer.Trigger>
      </MobileNav>
    </>
  );
}
