import { For, createSignal } from "solid-js";
import { Combobox } from "../../../src/combobox";
import { Field } from "../../../src/field";

const fruits = ["Apple", "Banana", "Cherry", "Grape", "Lemon"];

function Popup(props: { prefix: string; renderer?: boolean }) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4}>
        <Combobox.Popup class="popup" id={`${props.prefix}-popup`}>
          <Combobox.Empty id={`${props.prefix}-empty`}>No fruit</Combobox.Empty>
          <Combobox.List id={`${props.prefix}-list`}>
            {(item: string) => (
              <Combobox.Item
                class="item"
                value={item}
                disabled={item === "Grape"}
              >
                {item}
                <Combobox.ItemIndicator class="indicator">
                  ✓
                </Combobox.ItemIndicator>
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

export default function ComboboxFixture() {
  const [value, setValue] = createSignal<string | null>("Banana");
  const [reason, setReason] = createSignal("");
  const [tags, setTags] = createSignal<string[]>(["Apple"]);
  const [submitted, setSubmitted] = createSignal("");
  return (
    <form
      id="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!(event.currentTarget instanceof HTMLFormElement)) return;
        setSubmitted(
          JSON.stringify([...new FormData(event.currentTarget).entries()]),
        );
      }}
    >
      <Field.Root name="fruit">
        <Field.Label id="label">Fruit</Field.Label>
        <Combobox.Root
          items={fruits}
          value={value()}
          onValueChange={(next, details) => {
            setValue(next);
            setReason(details.reason);
          }}
        >
          <Combobox.InputGroup id="group" class="group">
            <Combobox.Input id="input" placeholder="Pick a fruit" />
            <Combobox.Clear id="clear">x</Combobox.Clear>
            <Combobox.Trigger id="trigger">▼</Combobox.Trigger>
          </Combobox.InputGroup>
          <Popup prefix="single" />
        </Combobox.Root>
      </Field.Root>
      <p id="value">{String(value())}</p>
      <p id="reason">{reason()}</p>
      <Combobox.Root
        items={fruits}
        multiple
        value={tags()}
        onValueChange={(next) => setTags([...next])}
        name="tags"
      >
        <Combobox.Chips id="chips" class="group">
          <For each={tags()}>
            {(tag) => (
              <Combobox.Chip class="chip">
                {tag}
                <Combobox.ChipRemove
                  class="chip-remove"
                  aria-label={`Remove ${tag}`}
                >
                  x
                </Combobox.ChipRemove>
              </Combobox.Chip>
            )}
          </For>
          <Combobox.Input id="tags-input" placeholder="Add" />
        </Combobox.Chips>
        <Popup prefix="multi" />
      </Combobox.Root>
      <p id="tags">{tags().join(",")}</p>
      <button id="submit" type="submit">
        Submit
      </button>
      <p id="submitted">{submitted()}</p>
      <button id="outside" type="button">
        Outside
      </button>
    </form>
  );
}
