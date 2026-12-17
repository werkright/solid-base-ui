import { omit } from "solid-js";
import { useRender } from "@werkright/solid-base-ui/use-render";
import { mergeProps } from "@werkright/solid-base-ui/merge-props";
import styles from "./index.module.css";

interface TextProps extends useRender.ComponentProps<"p"> {}

function Text(props: TextProps) {
  const element = useRender({
    defaultTagName: "p",
    get render() {
      return props.render;
    },
    props: mergeProps({ class: styles.Text }, omit(props, "render")),
  });

  return element;
}

export default function ExampleText() {
  return (
    <div>
      <Text>Text component rendered as a paragraph tag</Text>
      <Text render={(props) => <strong {...props} />}>
        Text component rendered as a strong tag
      </Text>
    </div>
  );
}
