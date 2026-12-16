import { For, createSignal } from "solid-js";
import { Combobox } from "../../../src/combobox";

const numbered = Array.from({ length: 1000 }, (_, i) => `Item ${i + 1}`);
const produce = Combobox.createItems(
  [
    { id: "a", name: "Apricot" },
    { id: "b", name: "Blackberry" },
    { id: "c", name: "Cantaloupe" },
  ],
  { getValue: (item) => item.id, getLabel: (item) => item.name },
);
const grid = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2"];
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
      <Extras />
    </form>
  );
}

function Virtualized() {
  const [start, setStart] = createSignal(0);
  const [highlight, setHighlight] = createSignal("");
  const [value, setValue] = createSignal<string | null>(null);
  return (
    <>
      <Combobox.Root
        items={numbered}
        virtualized
        value={value()}
        onValueChange={setValue}
        onItemHighlighted={(item, details) => {
          setHighlight(`${String(item)}@${details.index}`);
          if (details.index < 0) return;
          if (details.index < start()) setStart(details.index);
          else if (details.index >= start() + 8) setStart(details.index - 7);
        }}
      >
        <Combobox.Input id="virtual-input" />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup class="popup" id="virtual-popup">
              <Combobox.List id="virtual-list">
                <VirtualWindow start={start()} />
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <p id="virtual-highlight">{highlight()}</p>
      <p id="virtual-value">{String(value())}</p>
    </>
  );
}

function VirtualWindow(props: { start: number }) {
  const filtered = Combobox.useFilteredItems();
  return (
    <For each={filtered().slice(props.start, props.start + 8)}>
      {(item, i) => (
        <Combobox.Item class="item" value={item} index={props.start + i()}>
          {String(item)}
        </Combobox.Item>
      )}
    </For>
  );
}

function Extras() {
  const [reasons, setReasons] = createSignal<string[]>([]);
  const [produceValue, setProduceValue] = createSignal<string | null>("b");
  const [cell, setCell] = createSignal("");
  const actions: { current: Combobox.Root.Actions | null } = { current: null };
  const [target, setTarget] = createSignal<HTMLButtonElement>();
  return (
    <div>
      <style>
        {`.fade { transition: opacity 200ms; } .fade[data-starting-style], .fade[data-ending-style] { opacity: 0; }`}
      </style>
      <Virtualized />
      <Combobox.Root
        items={produce}
        value={produceValue()}
        onValueChange={setProduceValue}
      >
        <Combobox.Input id="produce-input" />
        <Combobox.Clear id="produce-clear" class="fade">
          x
        </Combobox.Clear>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup class="popup" id="produce-popup">
              <Combobox.List>
                {(item: { id: string; name: string }) => (
                  <Combobox.Item class="item" value={item.id}>
                    {item.name}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <p id="produce-value">{String(produceValue())}</p>
      <Combobox.Root
        items={fruits}
        defaultValue="Apple"
        actionsRef={actions}
        onOpenChange={(open, details) => {
          setReasons((list) => [...list, `${open}:${details.reason}`]);
          if (!open && details.reason === "escape-key")
            details.preventUnmountOnClose();
        }}
      >
        <Combobox.Trigger id="dialog-trigger">
          <Combobox.Value />
        </Combobox.Trigger>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup
              class="popup"
              id="dialog-popup"
              finalFocus={() => target() ?? false}
            >
              <Combobox.Input id="dialog-input" />
              <Combobox.List>
                {(item: string) => (
                  <Combobox.Item class="item" value={item}>
                    {item}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <p id="dialog-reasons">{reasons().join(",")}</p>
      <button
        id="dialog-unmount"
        type="button"
        onClick={() => actions.current?.unmount()}
      >
        Unmount
      </button>
      <button id="dialog-final" type="button" ref={setTarget}>
        Final
      </button>
      <Combobox.Root
        items={grid}
        grid
        onValueChange={(next) => setCell(String(next))}
      >
        <Combobox.Input id="grid-input" />
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup class="popup" id="grid-popup">
              <Combobox.List>
                <For each={["A", "B", "C"]}>
                  {(row) => (
                    <Combobox.Row>
                      <For each={grid.filter((entry) => entry.startsWith(row))}>
                        {(entry) => (
                          <Combobox.Item class="item" value={entry}>
                            {entry}
                          </Combobox.Item>
                        )}
                      </For>
                    </Combobox.Row>
                  )}
                </For>
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <p id="grid-value">{cell()}</p>
    </div>
  );
}
