import { createSignal } from "solid-js";
import { CSPProvider } from "../../../src/csp-provider";
import { Tabs } from "../../../src/tabs";

export default function TabsFixture() {
  const [value, setValue] = createSignal<unknown>("b");
  const [log, setLog] = createSignal("none");
  return (
    <>
      <p id="log">{log()}</p>
      <Tabs.Root id="basic" defaultValue="one">
        <Tabs.List id="basic-list" class="tab-list">
          <Tabs.Tab value="one" id="tab-one">
            One
          </Tabs.Tab>
          <Tabs.Tab value="two" id="tab-two" disabled>
            Two
          </Tabs.Tab>
          <Tabs.Tab value="three" id="tab-three">
            Three
          </Tabs.Tab>
          <Tabs.Indicator id="indicator" class="tab-indicator" />
        </Tabs.List>
        <Tabs.Panel value="one" id="panel-one">
          First
        </Tabs.Panel>
        <Tabs.Panel value="two" id="panel-two">
          Second
        </Tabs.Panel>
        <Tabs.Panel value="three" id="panel-three" keepMounted>
          Third
        </Tabs.Panel>
      </Tabs.Root>
      <Tabs.Root
        id="controlled"
        orientation="vertical"
        value={value()}
        onValueChange={(next, details) => {
          setLog(
            `${String(next)} ${details.reason} ${details.activationDirection}`,
          );
          setValue(next);
        }}
      >
        <Tabs.List
          activateOnFocus
          loopFocus={false}
          style={{ display: "flex", "flex-direction": "column", width: "4rem" }}
        >
          <Tabs.Tab value="a" id="tab-a">
            A
          </Tabs.Tab>
          <Tabs.Tab value="b" id="tab-b">
            B
          </Tabs.Tab>
          <Tabs.Tab value="c" id="tab-c">
            C
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Panel A</Tabs.Panel>
        <Tabs.Panel value="b" id="panel-b">
          Panel B
        </Tabs.Panel>
        <Tabs.Panel value="c">Panel C</Tabs.Panel>
      </Tabs.Root>
      <button id="external" onClick={() => setValue("c")}>
        External
      </button>
      <Tabs.Root
        id="fallback"
        onValueChange={(next, details) =>
          setLog(`fallback ${String(next)} ${details.reason}`)
        }
      >
        <Tabs.List>
          <Tabs.Tab value="x" id="tab-x">
            X
          </Tabs.Tab>
          <Tabs.Tab value="y">Y</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="x" id="panel-x">
          Panel X
        </Tabs.Panel>
      </Tabs.Root>
      <CSPProvider nonce="tabs-nonce">
        <Tabs.Root id="prehydrated" defaultValue="q">
          <Tabs.List class="tab-list">
            <Tabs.Tab value="p">P</Tabs.Tab>
            <Tabs.Tab value="q" id="tab-q">
              Second tab
            </Tabs.Tab>
            <Tabs.Indicator
              id="prehydrated-indicator"
              class="tab-indicator"
              renderBeforeHydration
              style={(state) => ({
                "--state-width": `${state.activeTabSize?.width ?? 0}px`,
              })}
            />
          </Tabs.List>
        </Tabs.Root>
      </CSPProvider>
    </>
  );
}
