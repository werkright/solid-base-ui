import { createSignal } from "solid-js";
import { Autocomplete } from "../../../src/autocomplete";
import { Combobox } from "../../../src/combobox";
import { Dialog } from "../../../src/dialog";

type Country = { value: string; label: string };
const countries: Country[] = [
  { value: "algeria", label: "Algeria" },
  { value: "austria", label: "Austria" },
  { value: "germany", label: "Germany" },
  { value: "niger", label: "Niger" },
  { value: "nigeria", label: "Nigeria" },
  { value: "spain", label: "Spain" },
];

type Produce = { value: string; label: string };
type ProduceGroup = { value: string; items: Produce[] };
const produce: ProduceGroup[] = [
  {
    value: "Fruits",
    items: [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" },
    ],
  },
  {
    value: "Vegetables",
    items: [
      { value: "carrot", label: "Carrot" },
      { value: "leek", label: "Leek" },
    ],
  },
];

const commands = ["Open file", "Save file", "Close window"];

export default function ComboboxPopupFixture() {
  const [country, setCountry] = createSignal<Country | null>(null);
  const [picked, setPicked] = createSignal("none");
  const [palette, setPalette] = createSignal(false);
  const [paletteReason, setPaletteReason] = createSignal("none");
  return (
    <>
      <p id="country">{country()?.label ?? "none"}</p>
      <div style={{ "margin-left": "200px" }}>
        <Combobox.Root
          items={countries}
          value={country()}
          onValueChange={(value: Country | null) => setCountry(value)}
        >
          <Combobox.Trigger id="country-trigger">
            <Combobox.Value placeholder="Select country" />
          </Combobox.Trigger>
          <Combobox.Portal>
            <Combobox.Positioner id="country-positioner" sideOffset={4}>
              <Combobox.Popup id="country-popup" class="popup">
                <Combobox.Input id="country-input" placeholder="Search" />
                <Combobox.Empty>No countries</Combobox.Empty>
                <Combobox.List id="country-list">
                  {(item: Country) => (
                    <Combobox.Item class="item" value={item}>
                      {item.label}
                    </Combobox.Item>
                  )}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
      </div>

      <p id="picked">{picked()}</p>
      <Combobox.Root
        items={produce}
        onValueChange={(value: Produce | null) =>
          setPicked(value?.label ?? "none")
        }
      >
        <Combobox.Input id="produce-input" placeholder="Produce" />
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4}>
            <Combobox.Popup class="popup">
              <Combobox.List>
                {(group: ProduceGroup) => (
                  <Combobox.Group items={group.items}>
                    <Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
                    <Combobox.Collection>
                      {(item: Produce) => (
                        <Combobox.Item class="item" value={item}>
                          {item.label}
                        </Combobox.Item>
                      )}
                    </Combobox.Collection>
                  </Combobox.Group>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>

      <p id="palette-reason">{paletteReason()}</p>
      <Dialog.Root
        open={palette()}
        onOpenChange={(open, details) => {
          setPaletteReason(details.reason);
          setPalette(open);
        }}
      >
        <Dialog.Trigger id="palette-trigger">Command palette</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup id="palette-popup" class="dialog-popup">
            <Dialog.Title>Commands</Dialog.Title>
            <Autocomplete.Root open inline items={commands}>
              <Autocomplete.Input id="palette-input" aria-label="Command" />
              <Autocomplete.List id="palette-list">
                {(item: string) => (
                  <Autocomplete.Item class="item" value={item}>
                    {item}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Root>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
