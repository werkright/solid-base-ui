import type { JSX } from "@solidjs/web";
import { For, createSignal } from "solid-js";
import { DirectionProvider } from "../../../src/direction-provider";
import { Field } from "../../../src/field";
import { Slider } from "../../../src/slider";

const root: JSX.CSSProperties = { width: "200px", margin: "16px 0" };
const control: JSX.CSSProperties = {
  display: "flex",
  "align-items": "center",
  position: "relative",
  height: "20px",
  "touch-action": "none",
  "user-select": "none",
};
const track: JSX.CSSProperties = {
  width: "100%",
  height: "4px",
  background: "#ddd",
};
const vertical: JSX.CSSProperties = {
  ...control,
  "flex-direction": "column",
  height: "120px",
  width: "20px",
};
const verticalTrack: JSX.CSSProperties = {
  width: "4px",
  height: "100%",
  background: "#ddd",
};
const indicator: JSX.CSSProperties = { background: "#333" };
const thumb: JSX.CSSProperties = {
  width: "16px",
  height: "16px",
  "border-radius": "50%",
  background: "#333",
};

export default function SliderFixture() {
  const [log, setLog] = createSignal("");
  const [committed, setCommitted] = createSignal("");
  const [controlled, setControlled] = createSignal(40);
  const [submitted, setSubmitted] = createSignal("");
  return (
    <>
      <p id="log">{log()}</p>
      <p id="committed">{committed()}</p>
      <Slider.Root
        id="single"
        defaultValue={30}
        style={root}
        onValueChange={(value, details) =>
          setLog(`${value} ${details.reason} ${details.activeThumbIndex}`)
        }
        onValueCommitted={(value, details) =>
          setCommitted(`${value} ${details.reason}`)
        }
      >
        <Slider.Label>Volume</Slider.Label>
        <Slider.Value id="single-value" />
        <Slider.Control id="single-control" style={control}>
          <Slider.Track style={track}>
            <Slider.Indicator id="single-indicator" style={indicator} />
          </Slider.Track>
          <Slider.Thumb id="single-thumb" style={thumb} />
        </Slider.Control>
      </Slider.Root>
      <Slider.Root
        id="range"
        defaultValue={[20, 60]}
        minStepsBetweenValues={5}
        style={root}
        format={{ style: "unit", unit: "percent" }}
      >
        <Slider.Value id="range-value" />
        <Slider.Control id="range-control" style={control}>
          <Slider.Track style={track}>
            <Slider.Indicator id="range-indicator" style={indicator} />
          </Slider.Track>
          <For each={[0, 1]}>
            {(index) => (
              <Slider.Thumb
                index={index}
                class="range-thumb"
                getAriaLabel={(i) => (i === 0 ? "Minimum" : "Maximum")}
                style={thumb}
              />
            )}
          </For>
        </Slider.Control>
      </Slider.Root>
      <p id="controlled-value">{controlled()}</p>
      <Slider.Root
        id="controlled"
        value={controlled()}
        style={root}
        onValueChange={(value, details) => {
          if (value > 80) details.cancel();
          else setControlled(value);
        }}
      >
        <Slider.Control style={control}>
          <Slider.Track style={track}>
            <Slider.Indicator style={indicator} />
          </Slider.Track>
          <Slider.Thumb
            id="controlled-thumb"
            aria-label="Controlled"
            style={thumb}
          />
        </Slider.Control>
      </Slider.Root>
      <Slider.Root
        id="vertical"
        orientation="vertical"
        defaultValue={50}
        style={root}
      >
        <Slider.Control id="vertical-control" style={vertical}>
          <Slider.Track style={verticalTrack}>
            <Slider.Indicator id="vertical-indicator" style={indicator} />
          </Slider.Track>
          <Slider.Thumb
            id="vertical-thumb"
            aria-label="Vertical"
            style={thumb}
          />
        </Slider.Control>
      </Slider.Root>
      <DirectionProvider direction="rtl">
        <div dir="rtl">
          <Slider.Root id="rtl" defaultValue={50} style={root}>
            <Slider.Control id="rtl-control" style={control}>
              <Slider.Track style={track}>
                <Slider.Indicator style={indicator} />
              </Slider.Track>
              <Slider.Thumb id="rtl-thumb" aria-label="RTL" style={thumb} />
            </Slider.Control>
          </Slider.Root>
        </div>
      </DirectionProvider>
      <Slider.Root
        id="edge"
        thumbAlignment="edge"
        defaultValue={0}
        style={root}
      >
        <Slider.Control id="edge-control" style={control}>
          <Slider.Track style={track}>
            <Slider.Indicator id="edge-indicator" style={indicator} />
          </Slider.Track>
          <Slider.Thumb id="edge-thumb" aria-label="Edge" style={thumb} />
        </Slider.Control>
      </Slider.Root>
      <Slider.Root id="disabled" disabled defaultValue={10} style={root}>
        <Slider.Control style={control}>
          <Slider.Track style={track} />
          <Slider.Thumb
            id="disabled-thumb"
            aria-label="Disabled"
            style={thumb}
          />
        </Slider.Control>
      </Slider.Root>
      <form
        id="form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(
            new FormData(event.currentTarget).getAll("price").join(","),
          );
        }}
      >
        <Field.Root id="price-field" name="price">
          <Field.Label id="price-label">Price</Field.Label>
          <Slider.Root id="price" defaultValue={25} style={root}>
            <Slider.Control style={control}>
              <Slider.Track style={track} />
              <Slider.Thumb id="price-thumb" style={thumb} />
            </Slider.Control>
          </Slider.Root>
        </Field.Root>
        <button id="submit" type="submit">
          Submit
        </button>
      </form>
      <p id="submitted">{submitted()}</p>
    </>
  );
}
