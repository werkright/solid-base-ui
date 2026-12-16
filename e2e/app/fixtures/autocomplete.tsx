import { createSignal } from "solid-js";
import { Autocomplete } from "../../../src/autocomplete";

const tags = ["feature", "fix", "docs", "refactor", "test"];

export default function AutocompleteFixture() {
  const [value, setValue] = createSignal("");
  const [highlighted, setHighlighted] = createSignal("");
  return (
    <>
      <Autocomplete.Root
        items={tags}
        value={value()}
        onValueChange={setValue}
        onItemHighlighted={(item) => setHighlighted(String(item ?? ""))}
        name="search"
      >
        <Autocomplete.Input id="input" placeholder="Search tags" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={4}>
            <Autocomplete.Popup class="popup" id="popup">
              <Autocomplete.Empty id="empty">No tags</Autocomplete.Empty>
              <Autocomplete.List id="list">
                {(tag: string) => (
                  <Autocomplete.Item class="item" value={tag}>
                    {tag}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <p id="value">{value()}</p>
      <p id="highlighted">{highlighted()}</p>
      <Autocomplete.Root items={tags} mode="both">
        <Autocomplete.Input id="inline-input" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup class="popup" id="inline-popup">
              <Autocomplete.List>
                {(tag: string) => (
                  <Autocomplete.Item class="item" value={tag}>
                    {tag}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <button id="outside">Outside</button>
    </>
  );
}
