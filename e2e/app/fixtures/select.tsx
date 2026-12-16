import { For, createSignal } from "solid-js";
import { Field } from "../../../src/field";
import { Select } from "../../../src/select";

type SelectActions = Select.Root.Actions;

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
  const [outsideClicks, setOutsideClicks] = createSignal(0);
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
      <button id="outside" onClick={() => setOutsideClicks((n) => n + 1)}>
        Outside
      </button>
      <p id="outside-clicks">{outsideClicks()}</p>
      <Extras />
    </>
  );
}

const many = Array.from({ length: 40 }, (_, i) => `Option ${i + 1}`);

function Extras() {
  const [reasons, setReasons] = createSignal<string[]>([]);
  const actions: { current: SelectActions | null } = { current: null };
  const [target, setTarget] = createSignal<HTMLButtonElement>();
  const log = (open: boolean, reason: string) =>
    setReasons((list) => [...list, `${open}:${reason}`]);
  return (
    <div style={{ "margin-top": "40vh" }}>
      <style>
        {`.fade { transition: opacity 200ms; } .fade[data-starting-style], .fade[data-ending-style] { opacity: 0; }`}
      </style>
      <Select.Root
        defaultValue="Option 2"
        onOpenChange={(open, details) => log(open, details.reason)}
      >
        <Select.Trigger id="long" class="trigger">
          <Select.Value id="long-value" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup class="popup" id="long-popup">
              <Select.ScrollUpArrow id="long-up" class="arrow fade" />
              <Select.List id="long-list">
                <For each={many}>
                  {(entry) => (
                    <Select.Item class="item" value={entry}>
                      <Select.ItemText>{entry}</Select.ItemText>
                    </Select.Item>
                  )}
                </For>
              </Select.List>
              <Select.ScrollDownArrow id="long-down" class="arrow fade" />
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Select.Root
        actionsRef={actions}
        defaultValue="a"
        onOpenChange={(open, details) => {
          log(open, details.reason);
          if (!open) details.preventUnmountOnClose();
        }}
      >
        <Select.Trigger id="held" class="trigger">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner alignItemWithTrigger={false}>
            <Select.Popup
              class="popup"
              id="held-popup"
              finalFocus={() => target() ?? false}
            >
              <For each={["a", "b"]}>
                {(entry) => (
                  <Select.Item class="item" value={entry}>
                    <Select.ItemText>{entry}</Select.ItemText>
                    <Select.ItemIndicator
                      class="fade indicator"
                      keepMounted
                      id={`held-indicator-${entry}`}
                    >
                      ✓
                    </Select.ItemIndicator>
                  </Select.Item>
                )}
              </For>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <button id="unmount" onClick={() => actions.current?.unmount()}>
        Unmount
      </button>
      <button id="final-target" ref={setTarget}>
        Final
      </button>
      <p id="reasons">{reasons().join(",")}</p>
    </div>
  );
}
