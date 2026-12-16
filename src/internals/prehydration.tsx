import { isServer } from "@solidjs/web";
import { Show, createSignal, isHydrating, onSettled } from "solid-js";
import { useCSPContext } from "../csp-provider/parts";

/**
 * An inline script that runs before hydration, like Base UI's PrehydrationScript. The client
 * claims the server node while hydrating and drops it afterwards. Callers pass the script text
 * behind `isServer`, so it stays out of client bundles.
 */
export function PrehydrationScript(props: { script: string }) {
  const csp = useCSPContext();
  const [pending, setPending] = createSignal(isServer || isHydrating());
  onSettled(() => {
    setPending(false);
  });
  return (
    <Show when={pending()}>
      <script nonce={csp.nonce}>{props.script}</script>
    </Show>
  );
}
