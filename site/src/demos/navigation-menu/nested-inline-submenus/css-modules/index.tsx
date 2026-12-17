import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import { NavigationMenu } from "@werkright/solid-base-ui/navigation-menu";
import { useMediaQuery } from "@werkright/solid-base-ui/unstable-use-media-query";
import styles from "./index.module.css";

export default function ExampleNavigationMenu() {
  const isDesktop = useMediaQuery("(min-width: 700px)", {
    defaultMatches: true,
  });

  return (
    <NavigationMenu.Root class={styles.Root}>
      <NavigationMenu.List class={styles.List}>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger class={styles.Trigger}>
            Product
            <NavigationMenu.Icon class={styles.Icon}>
              <CaretDownIcon />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content
            class={`${styles.Content} ${styles.ProductContent}`}
          >
            <NavigationMenu.Root
              class={styles.SubmenuRoot}
              orientation={isDesktop() ? "vertical" : "horizontal"}
              defaultValue="developers"
            >
              <div class={styles.SubmenuLayout}>
                <NavigationMenu.List class={styles.SubmenuList}>
                  <For each={audienceMenus}>
                    {(menu) => (
                      <NavigationMenu.Item value={menu.value}>
                        <NavigationMenu.Trigger class={styles.SubmenuTrigger}>
                          <span class={styles.SubmenuLabel}>{menu.label}</span>
                          <span class={styles.SubmenuHint}>{menu.hint}</span>
                        </NavigationMenu.Trigger>
                        <NavigationMenu.Content class={styles.SubmenuContent}>
                          <div>
                            <h4 class={styles.SubmenuTitle}>{menu.title}</h4>
                            <p class={styles.SubmenuDescription}>
                              {menu.description}
                            </p>
                          </div>
                          <ul class={styles.LinkList}>
                            <For each={menu.links}>
                              {(link) => (
                                <li>
                                  <Link
                                    class={styles.LinkCard}
                                    href={link.href}
                                  >
                                    <h5 class={styles.LinkTitle}>
                                      {link.title}
                                    </h5>
                                    <p class={styles.LinkDescription}>
                                      {link.description}
                                    </p>
                                  </Link>
                                </li>
                              )}
                            </For>
                          </ul>
                        </NavigationMenu.Content>
                      </NavigationMenu.Item>
                    )}
                  </For>
                </NavigationMenu.List>

                <NavigationMenu.Viewport class={styles.SubmenuViewport} />
              </div>
            </NavigationMenu.Root>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Trigger class={styles.Trigger}>
            Learn
            <NavigationMenu.Icon class={styles.Icon}>
              <CaretDownIcon />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content
            class={`${styles.Content} ${styles.GuidesContent}`}
          >
            <div class={styles.GuidesPanel}>
              <div>
                <h4 class={styles.SubmenuTitle}>{guidesPanel.title}</h4>
                <p class={styles.SubmenuDescription}>
                  {guidesPanel.description}
                </p>
              </div>
              <ul class={styles.LinkList}>
                <For each={guideLinks}>
                  {(link) => (
                    <li>
                      <Link class={styles.LinkCard} href={link.href}>
                        <h5 class={styles.LinkTitle}>{link.title}</h5>
                        <p class={styles.LinkDescription}>{link.description}</p>
                      </Link>
                    </li>
                  )}
                </For>
              </ul>
            </div>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <Link class={styles.Trigger} href="/overview/changelog">
            Releases
          </Link>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <Link
            class={styles.Trigger}
            href="https://github.com/werkright/solid-base-ui"
          >
            GitHub
          </Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>

      <NavigationMenu.Portal>
        <NavigationMenu.Positioner
          class={styles.Positioner}
          sideOffset={10}
          collisionPadding={{ top: 5, bottom: 5, left: 20, right: 20 }}
          collisionAvoidance={{ side: "none" }}
        >
          <NavigationMenu.Popup class={styles.Popup}>
            <NavigationMenu.Arrow class={styles.Arrow} />
            <NavigationMenu.Viewport class={styles.Viewport} />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}

function Link(props: NavigationMenu.Link.Props) {
  return (
    <NavigationMenu.Link
      render={(linkProps) => <a {...linkProps} />}
      {...props}
    />
  );
}

function CaretDownIcon(props: JSX.SvgSVGAttributes<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
      style={{ display: "block" }}
      {...props}
    >
      <path d="M12 6H4l4 4.5z" />
    </svg>
  );
}

const audienceMenus = [
  {
    value: "developers",
    label: "Developers",
    hint: "Go from idea to UI faster.",
    title: "Build product UI without giving up control",
    description:
      "Start with accessible parts and shape them to your app instead of working around a preset design system.",
    links: [
      {
        href: "/overview/quick-start",
        title: "Quick start",
        description:
          "Install Base UI and get your first interactive primitive on screen fast.",
      },
      {
        href: "/handbook/composition",
        title: "Composition",
        description:
          "Wrap and combine parts to match your product structure without hacks.",
      },
    ],
  },
  {
    value: "systems",
    label: "Design Systems",
    hint: "Keep patterns aligned across teams.",
    title: "Turn shared standards into working components",
    description:
      "Connect tokens, states, and accessibility rules once, then give every product team the same solid starting point.",
    links: [
      {
        href: "/handbook/styling",
        title: "Styling",
        description:
          "Map tokens and component states to your own CSS or utility setup.",
      },
      {
        href: "/overview/accessibility",
        title: "Accessibility",
        description:
          "Review keyboard support and semantic defaults before anything ships.",
      },
      {
        href: "/components/tooltip",
        title: "Tooltip",
        description:
          "Set one clear pattern for lightweight help, hints, and field guidance.",
      },
      {
        href: "/components/popover",
        title: "Popover",
        description:
          "Handle richer anchored panels like menus, inspectors, and onboarding.",
      },
    ],
  },
  {
    value: "managers",
    label: "Engineering Leads",
    hint: "Roll out shared UI without drag.",
    title: "Give squads clear defaults and room to move",
    description:
      "Use the docs to align on quality bars, upgrades, and extension points while still leaving teams space to customize.",
    links: [
      {
        href: "/overview/changelog",
        title: "Releases",
        description:
          "Track version changes and migration notes before upgrades surprise teams.",
      },
      {
        href: "/handbook/typescript",
        title: "TypeScript",
        description:
          "See how the primitives type custom wrappers and shared abstractions.",
      },
      {
        href: "/handbook/forms",
        title: "Forms",
        description:
          "Standardize validation and field patterns teams reach for constantly.",
      },
    ],
  },
  {
    value: "startups",
    label: "Startups",
    hint: "Ship polished basics while things change.",
    title: "Get sturdy UI foundations in place early",
    description:
      "Cover the hard interaction details now so your team can spend more time on the product ideas that actually differentiate you.",
    links: [
      {
        href: "/overview/quick-start",
        title: "Quick start",
        description:
          "Get the package installed and your first component working in minutes.",
      },
      {
        href: "/components/menu",
        title: "Menu",
        description:
          "Add action menus with keyboard support and focus handling already done.",
      },
      {
        href: "/components/dialog",
        title: "Dialog",
        description:
          "Launch settings or upgrade flows without rebuilding focus management.",
      },
    ],
  },
] as const;

const guidesPanel = {
  title: "Where teams usually start",
  description:
    "These are the docs people reach for first when they are turning a prototype into shared UI.",
} as const;

const guideLinks = [
  {
    href: "/overview/accessibility",
    title: "Accessibility handbook",
    description:
      "Take a practical pass over focus order, semantics, and keyboard support.",
  },
  {
    href: "/handbook/composition",
    title: "Composition handbook",
    description:
      "Learn when to wrap parts, share behavior, and expose flexible APIs.",
  },
  {
    href: "/handbook/styling",
    title: "Styling handbook",
    description:
      "Apply tokens and state styles without fighting the underlying markup.",
  },
] as const;
