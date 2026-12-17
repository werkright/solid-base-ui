import { Repeat } from "solid-js";
import { ScrollArea } from "@werkright/solid-base-ui/scroll-area";
import styles from "./index.module.css";

export default function ExampleScrollAreaBoth() {
  return (
    <ScrollArea.Root class={styles.ScrollArea}>
      <ScrollArea.Viewport class={styles.Viewport}>
        <ScrollArea.Content class={styles.Content}>
          <ul class={styles.Grid}>
            <Repeat count={100}>
              {(i) => <li class={styles.Item}>{i + 1}</li>}
            </Repeat>
          </ul>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar class={styles.Scrollbar}>
        <ScrollArea.Thumb class={styles.Thumb} />
      </ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar class={styles.Scrollbar} orientation="horizontal">
        <ScrollArea.Thumb class={styles.Thumb} />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner />
    </ScrollArea.Root>
  );
}
