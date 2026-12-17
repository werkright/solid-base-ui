import type { RouteProps } from "@solidjs/router";
import { DocPage } from "@/components/layout/doc-page";

export default function Doc(props: RouteProps<"/:section/:slug">) {
  return <DocPage href={`/${props.params.section}/${props.params.slug}`} />;
}
