import { createSignal } from "solid-js";
import { Toggle } from "../../../src/toggle";
import { ToggleGroup } from "../../../src/toggle-group";

export default function ToggleGroupFixture() {
  const [value, setValue] = createSignal<string[]>(["left"]);
  const [multi, setMulti] = createSignal("none");
  return (
    <>
      <p id="value">{value().join(",") || "none"}</p>
      <p id="multi">{multi()}</p>
      <ToggleGroup
        id="single"
        value={value()}
        onValueChange={(next) => setValue(next)}
      >
        <Toggle value="left" id="left">
          Left
        </Toggle>
        <Toggle value="center" id="center" disabled>
          Center
        </Toggle>
        <Toggle value="right" id="right">
          Right
        </Toggle>
      </ToggleGroup>
      <ToggleGroup
        id="multiple"
        multiple
        orientation="vertical"
        loopFocus={false}
        defaultValue={["bold"]}
        onValueChange={(next) => setMulti(next.join(","))}
      >
        <Toggle value="bold" id="bold">
          Bold
        </Toggle>
        <Toggle value="italic" id="italic">
          Italic
        </Toggle>
        <Toggle value="underline" id="underline">
          Underline
        </Toggle>
      </ToggleGroup>
      <ToggleGroup id="group-disabled" disabled>
        <Toggle value="x" id="x">
          X
        </Toggle>
      </ToggleGroup>
    </>
  );
}
