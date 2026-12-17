import { onSettled, type ParentProps } from "solid-js";
import { MAIN_CONTENT_ID } from "@/lib/site";
import { Header } from "./header";
import { SideNav } from "./side-nav";

/** Opens the reference row a `#hash` points at, like Base UI's reference accordion. */
function openHashTarget() {
  const target = location.hash
    ? document.getElementById(decodeURIComponent(location.hash.slice(1)))
    : null;
  const details = target?.closest("details");
  if (details && target?.tagName === "SUMMARY") details.open = true;
}

export function Layout(props: ParentProps) {
  onSettled(() => {
    openHashTarget();
    addEventListener("hashchange", openHashTarget);
    return () => removeEventListener("hashchange", openHashTarget);
  });
  return (
    <div class="RootLayout">
      <div class="RootLayoutContainer">
        <div class="RootLayoutContent">
          <div class="ContentLayoutRoot">
            <Header />
            <SideNav />
            <main class="ContentLayoutMain" id={MAIN_CONTENT_ID}>
              {props.children}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
