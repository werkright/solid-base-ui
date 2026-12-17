import type { ParentProps } from "solid-js";
import type { TocItem } from "@/generated/pages";
import { Footer } from "./footer";
import { QuickNav } from "./quick-nav";

/** Base UI's page frame: the quick nav beside the article, our footer below it. */
export function PageShell(
  props: ParentProps<{ title: string; toc: TocItem[] }>,
) {
  return (
    <div class="QuickNavContainer">
      <QuickNav title={props.title} toc={props.toc} />
      <div class="QuickNavContent">
        {props.children}
        <Footer />
      </div>
    </div>
  );
}
