import { createSignal } from "solid-js";
import { Toggle } from "../../../src/toggle";
import { ToggleGroup } from "../../../src/toggle-group";
import { Toolbar } from "../../../src/toolbar";

export default function ToolbarFixture() {
  const [log, setLog] = createSignal("none");
  return (
    <>
      <p id="log">{log()}</p>
      <Toolbar.Root id="toolbar">
        <Toolbar.Button id="cut" onClick={() => setLog("cut")}>
          Cut
        </Toolbar.Button>
        <Toolbar.Button id="copy" disabled onClick={() => setLog("copy")}>
          Copy
        </Toolbar.Button>
        <Toolbar.Button id="paste" disabled focusableWhenDisabled={false}>
          Paste
        </Toolbar.Button>
        <Toolbar.Separator id="separator" />
        <ToggleGroup id="align" defaultValue={["left"]}>
          <Toggle value="left" id="align-left">
            Left
          </Toggle>
          <Toggle value="right" id="align-right">
            Right
          </Toggle>
        </ToggleGroup>
        <Toolbar.Group id="group" disabled>
          <Toolbar.Button id="grouped">Grouped</Toolbar.Button>
        </Toolbar.Group>
        <Toolbar.Input id="input" defaultValue="abc" />
        <Toolbar.Link id="link" href="#docs">
          Docs
        </Toolbar.Link>
      </Toolbar.Root>
      <Toolbar.Root id="vertical" orientation="vertical" loopFocus={false}>
        <Toolbar.Button id="v1">One</Toolbar.Button>
        <Toolbar.Separator id="v-separator" />
        <Toolbar.Button id="v2">Two</Toolbar.Button>
      </Toolbar.Root>
    </>
  );
}
