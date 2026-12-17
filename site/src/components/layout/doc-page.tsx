import { Link, Meta, Title } from "@solidjs/meta";
import { Dynamic } from "@solidjs/web";
import { lazy, Show } from "solid-js";
import { meta, pages } from "@/generated/pages";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { NotFound } from "./not-found";

// One lazy component per page, so a page's content and demos load only when it is shown.
const components = Object.fromEntries(
  Object.entries(pages).map(([href, load]) => [href, lazy(load)]),
);

export function DocPage(props: { href: string }) {
  return (
    <Show when={components[props.href]} fallback={<NotFound />}>
      <Title>
        {props.href === "/"
          ? SITE_NAME
          : `${meta[props.href].title} · ${SITE_NAME}`}
      </Title>
      <Meta name="description" content={meta[props.href].description} />
      <Link
        rel="canonical"
        href={`${SITE_URL}${props.href === "/" ? "" : props.href}`}
      />
      <Dynamic component={components[props.href]} />
    </Show>
  );
}
