import { Title } from "@solidjs/meta";
import { SITE_NAME } from "@/lib/site";
import { Footer } from "./footer";

export function NotFound() {
  return (
    <div class="QuickNavContainer">
      <div class="QuickNavContent">
        <Title>{`Page not found · ${SITE_NAME}`}</Title>
        <h1 class="MdH1">Page not found</h1>
        <p class="MdP">
          This page does not exist. Pick a page from the navigation or go to the{" "}
          <a class="Link" href="/">
            documentation index
          </a>
          .
        </p>
        <Footer />
      </div>
    </div>
  );
}
