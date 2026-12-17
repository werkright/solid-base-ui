import { MAIN_CONTENT_ID } from "@/lib/site";
import { SearchControls } from "./search-controls";
import { Wordmark } from "./wordmark";

export function Header() {
  return (
    <header class="Header">
      <div class="HeaderInner">
        <a class="SkipNav" href={`#${MAIN_CONTENT_ID}`}>
          Skip to contents
        </a>
        <a href="/" class="HeaderLogoLink" aria-label="Go to the homepage">
          <Wordmark />
        </a>
        <div class="HeaderSearch">
          <SearchControls />
        </div>
      </div>
    </header>
  );
}
