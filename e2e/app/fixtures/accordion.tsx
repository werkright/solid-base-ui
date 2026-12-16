import { createSignal } from "solid-js";
import { Accordion } from "../../../src/accordion";

export default function AccordionFixture() {
  const [value, setValue] = createSignal<unknown[]>(["b"]);
  return (
    <>
      <p id="value">{value().join(",") || "none"}</p>
      <Accordion.Root id="single" defaultValue={["one"]}>
        <Accordion.Item value="one" id="item-one">
          <Accordion.Header>
            <Accordion.Trigger id="trigger-one">One</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel id="panel-one" class="accordion-panel">
            <p>First panel</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="two" id="item-two">
          <Accordion.Header>
            <Accordion.Trigger id="trigger-two">Two</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel id="panel-two" class="accordion-panel">
            <p>Second panel</p>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="three" disabled>
          <Accordion.Header>
            <Accordion.Trigger id="trigger-three">Three</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Disabled panel</Accordion.Panel>
        </Accordion.Item>
      </Accordion.Root>
      <Accordion.Root
        id="multiple"
        multiple
        value={value()}
        onValueChange={(next) => setValue(next)}
        hiddenUntilFound
      >
        <Accordion.Item value="a">
          <Accordion.Header>
            <Accordion.Trigger id="trigger-a">A</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel id="panel-a">Alpha needle</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="b">
          <Accordion.Header>
            <Accordion.Trigger id="trigger-b">B</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel id="panel-b">Beta</Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item
          value="c"
          onOpenChange={(_, details) => details.cancel()}
        >
          <Accordion.Header>
            <Accordion.Trigger id="trigger-c">C</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel id="panel-c">Gamma</Accordion.Panel>
        </Accordion.Item>
      </Accordion.Root>
    </>
  );
}
