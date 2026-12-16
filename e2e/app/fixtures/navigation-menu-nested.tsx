import { For, createSignal } from "solid-js";
import { NavigationMenu } from "../../../src/navigation-menu";

const audiences = [
  { value: "developers", label: "Developers", links: ["Docs", "API"] },
  { value: "designers", label: "Designers", links: ["Figma", "Tokens"] },
];

export default function NavigationMenuNestedFixture() {
  const [nested, setNested] = createSignal<unknown>("none");
  const [extra, setExtra] = createSignal(false);
  return (
    <>
      <p id="nested-value">{String(nested())}</p>
      <NavigationMenu.Root id="root">
        <NavigationMenu.List
          id="list"
          style={{
            display: "flex",
            gap: "8px",
            "list-style": "none",
            padding: "0",
          }}
        >
          <NavigationMenu.Item value="product">
            <NavigationMenu.Trigger id="product">
              Product
            </NavigationMenu.Trigger>
            <NavigationMenu.Content id="product-content">
              <NavigationMenu.Root
                id="inner-root"
                orientation="vertical"
                defaultValue="developers"
                onValueChange={(value) => setNested(value)}
              >
                <div style={{ display: "flex", gap: "8px" }}>
                  <NavigationMenu.List
                    id="inner-list"
                    style={{ "list-style": "none", padding: "0" }}
                  >
                    <For each={audiences}>
                      {(audience) => (
                        <NavigationMenu.Item value={audience.value}>
                          <NavigationMenu.Trigger
                            id={`inner-${audience.value}`}
                          >
                            {audience.label}
                          </NavigationMenu.Trigger>
                          <NavigationMenu.Content
                            id={`inner-${audience.value}-content`}
                          >
                            <For each={audience.links}>
                              {(link) => (
                                <NavigationMenu.Link href={`#${link}`}>
                                  {link}
                                </NavigationMenu.Link>
                              )}
                            </For>
                          </NavigationMenu.Content>
                        </NavigationMenu.Item>
                      )}
                    </For>
                  </NavigationMenu.List>
                  <NavigationMenu.Viewport
                    id="inner-viewport"
                    style={{ position: "relative", "min-width": "120px" }}
                  />
                </div>
              </NavigationMenu.Root>
            </NavigationMenu.Content>
          </NavigationMenu.Item>
          <NavigationMenu.Item value="learn">
            <NavigationMenu.Trigger id="learn">Learn</NavigationMenu.Trigger>
            <NavigationMenu.Content id="learn-content">
              <div style={{ width: "200px" }}>
                <NavigationMenu.Link href="#guides">Guides</NavigationMenu.Link>
                <button id="grow" onClick={() => setExtra(!extra())}>
                  Grow
                </button>
                {extra() ? (
                  <div id="extra" style={{ height: "100px" }}>
                    More
                  </div>
                ) : null}
              </div>
            </NavigationMenu.Content>
          </NavigationMenu.Item>
        </NavigationMenu.List>
        <NavigationMenu.Portal>
          <NavigationMenu.Positioner id="positioner" sideOffset={40}>
            <NavigationMenu.Popup id="popup" class="popup nav-popup">
              <NavigationMenu.Viewport
                id="viewport"
                style={{ position: "relative" }}
              />
            </NavigationMenu.Popup>
          </NavigationMenu.Positioner>
        </NavigationMenu.Portal>
      </NavigationMenu.Root>
    </>
  );
}
