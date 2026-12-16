import { createSignal } from "solid-js";
import { Button } from "../../../src/button";

export default function ButtonFixture() {
  const [count, setCount] = createSignal(0);
  return (
    <>
      <Button id="plain" onClick={() => setCount(count() + 1)}>
        Clicked {count()}
      </Button>
      <Button id="disabled" disabled onClick={() => setCount(count() + 100)}>
        Disabled
      </Button>
      <Button
        id="soft"
        disabled
        focusableWhenDisabled
        onClick={() => setCount(count() + 100)}
      >
        Soft disabled
      </Button>
      <Button
        id="div"
        nativeButton={false}
        render="div"
        onClick={() => setCount(count() + 1)}
      >
        Div button
      </Button>
    </>
  );
}
