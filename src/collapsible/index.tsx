import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

type RootProps = Omit<JSX.IntrinsicElements["details"], "onToggle"> & {
  onOpenChange?: (open: boolean) => void;
};

/** Native details, so it opens without script and in find in page. */
function Root(props: RootProps) {
  const rest = omit(props, "onOpenChange");
  return (
    <details
      {...rest}
      data-open={props.open ? "" : undefined}
      onToggle={(event) => props.onOpenChange?.(event.currentTarget.open)}
    />
  );
}

function Trigger(props: JSX.IntrinsicElements["summary"]) {
  return <summary {...props} />;
}

function Panel(props: JSX.IntrinsicElements["div"]) {
  return <div {...props} />;
}

export const Collapsible = { Root, Trigger, Panel };
