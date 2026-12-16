import { For, createSignal } from "solid-js";
import { Field } from "../../../src/field";
import { Select } from "../../../src/select";

const fruits = [
  { label: "Select a fruit", value: null },
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Blueberry", value: "blueberry" },
  { label: "Grapes", value: "grapes" },
  { label: "Pineapple", value: "pineapple" },
];
const tags = { red: "Red", green: "Green", blue: "Blue" };

function Items(props: { prefix: string }) {
  return (
    <Select.Portal>
      <Select.Positioner sideOffset={4}>
        <Select.Popup class="popup" id={`${props.prefix}-popup`}>
          <Select.ScrollUpArrow class="arrow" />
          <Select.List id={`${props.prefix}-list`}>
            <Select.Group>
              <Select.GroupLabel id={`${props.prefix}-group-label`}>
                Fruits
              </Select.GroupLabel>
              <For each={fruits}>
                {(fruit) => (
                  <Select.Item
                    class="item"
                    value={fruit.value}
                    disabled={fruit.value === "blueberry"}
                  >
                    <Select.ItemText>{fruit.label}</Select.ItemText>
                    <Select.ItemIndicator class="indicator">
                      ✓
                    </Select.ItemIndicator>
                  </Select.Item>
                )}
              </For>
            </Select.Group>
            <Select.Separator />
          </Select.List>
          <Select.ScrollDownArrow class="arrow" />
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  );
}

export default function SelectFixture() {
  const [value, setValue] = createSignal<string | null>("banana");
  const [reason, setReason] = createSignal("");
  const [submitted, setSubmitted] = createSignal("");
  return (
    <>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!(event.currentTarget instanceof HTMLFormElement)) return;
          const data = new FormData(event.currentTarget);
          setSubmitted(
            [...data.entries()]
              .map(([key, entry]) => `${key}=${String(entry)}`)
              .join("&"),
          );
        }}
      >
        <Select.Root items={fruits} name="fruit">
          <Select.Label class="label">Fruit</Select.Label>
          <Select.Trigger id="basic" class="trigger">
            <Select.Value id="basic-value" />
            <Select.Icon id="basic-icon" />
          </Select.Trigger>
          <Items prefix="basic" />
        </Select.Root>
        <Select.Root items={tags} name="tags" multiple defaultValue={["red"]}>
          <Select.Trigger id="multi" class="trigger">
            <Select.Value id="multi-value" placeholder="No tags" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner alignItemWithTrigger={false}>
              <Select.Popup class="popup" id="multi-popup">
                <For each={Object.entries(tags)}>
                  {([key, label]) => (
                    <Select.Item class="item" value={key}>
                      <Select.ItemText>{label}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Field.Root id="required-field">
          <Field.Label id="required-label">Required</Field.Label>
          <Select.Root items={fruits} name="required" required>
            <Select.Trigger id="required" class="trigger">
              <Select.Value placeholder="Pick one" />
            </Select.Trigger>
            <Items prefix="required" />
          </Select.Root>
          <Field.Error id="required-error" match="valueMissing">
            Pick a fruit
          </Field.Error>
        </Field.Root>
        <button id="submit" type="submit">
          Submit
        </button>
      </form>
      <p id="submitted">{submitted()}</p>
      <Select.Root
        items={fruits}
        value={value()}
        onValueChange={(next, details) => {
          setReason(details.reason);
          if (next !== "pineapple") setValue(next);
        }}
      >
        <Select.Trigger id="controlled" class="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner alignItemWithTrigger={false} sideOffset={4}>
            <Select.Popup class="popup" id="controlled-popup">
              <For each={fruits}>
                {(fruit) => (
                  <Select.Item class="item" value={fruit.value}>
                    {fruit.label}
                  </Select.Item>
                )}
              </For>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <p id="controlled-state">
        {String(value())}:{reason()}
      </p>
      <Select.Root items={fruits} defaultValue="apple" readOnly>
        <Select.Trigger id="readonly" class="trigger">
          <Select.Value />
        </Select.Trigger>
        <Items prefix="readonly" />
      </Select.Root>
      <Select.Root items={fruits} disabled>
        <Select.Trigger id="disabled" class="trigger">
          <Select.Value />
        </Select.Trigger>
        <Items prefix="disabled" />
      </Select.Root>
      <button id="outside">Outside</button>
    </>
  );
}
