import { Button } from "@werkright/solid-base-ui/button";
import { omit, type ComponentProps } from "solid-js";

type GhostButtonProps = Omit<ComponentProps<typeof Button>, "class"> & {
  class?: string;
  layout?: "text" | "icon";
};

export function GhostButton(props: GhostButtonProps) {
  const rest = omit(props, "layout", "class");
  return (
    <Button
      data-layout={props.layout ?? "text"}
      class={["GhostButton", props.class]}
      {...rest}
    />
  );
}
