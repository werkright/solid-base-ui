import { createEffect, createSignal } from "solid-js";
import { CSPProvider } from "../../../src/csp-provider";
import {
  DirectionProvider,
  useDirection,
} from "../../../src/direction-provider";
import { useMediaQuery } from "../../../src/unstable-use-media-query";

function Direction(props: { id: string }) {
  const direction = useDirection();
  return <span id={props.id}>{direction()}</span>;
}

function Media() {
  const wide = useMediaQuery("@media (min-width: 800px)", {
    defaultMatches: true,
  });
  return <span id="wide">{String(wide())}</span>;
}

function Seen(props: { id: string; noSsr?: boolean }) {
  const matches = useMediaQuery("(min-width: 10px)", {
    get noSsr() {
      return props.noSsr;
    },
  });
  const [seen, setSeen] = createSignal("");
  createEffect(matches, (value) => {
    setSeen((previous) => `${previous}${previous ? " " : ""}${value}`);
  });
  return (
    <span id={props.id} data-matches={String(matches())}>
      {seen()}
    </span>
  );
}

export default function DirectionFixture() {
  const [dir, setDir] = createSignal<"ltr" | "rtl">("rtl");
  return (
    <CSPProvider nonce="abc">
      <Direction id="outside" />
      <DirectionProvider direction={dir()}>
        <Direction id="inside" />
      </DirectionProvider>
      <button
        id="toggle"
        type="button"
        onClick={() => setDir(dir() === "rtl" ? "ltr" : "rtl")}
      >
        Toggle
      </button>
      <Media />
      <Seen id="hydrated-media" />
      <Seen id="no-ssr-media" noSsr />
    </CSPProvider>
  );
}
