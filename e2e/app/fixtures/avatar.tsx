import { createSignal } from "solid-js";
import { Avatar } from "../../../src/avatar";

const pixel =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

export default function AvatarFixture() {
  const [log, setLog] = createSignal<string[]>([]);
  const [src, setSrc] = createSignal("/missing.png");
  return (
    <>
      <p id="log">{log().join(",")}</p>
      <Avatar.Root id="loaded" class="avatar">
        <Avatar.Image
          id="loaded-image"
          src={pixel}
          alt="Pixel"
          onLoadingStatusChange={(status) =>
            setLog((list) => [...list, status])
          }
        />
        <Avatar.Fallback id="loaded-fallback">LD</Avatar.Fallback>
      </Avatar.Root>
      <Avatar.Root id="broken" class="avatar">
        <Avatar.Image id="broken-image" src={src()} alt="Broken" />
        <Avatar.Fallback id="broken-fallback" delay={300}>
          BR
        </Avatar.Fallback>
      </Avatar.Root>
      <button id="fix" onClick={() => setSrc(pixel)}>
        Fix
      </button>
      <Avatar.Root id="kept" class="avatar">
        <Avatar.Image
          id="kept-image"
          src="/missing-too.png"
          alt="Kept"
          keepMounted
        />
        <Avatar.Fallback id="kept-fallback">KM</Avatar.Fallback>
      </Avatar.Root>
    </>
  );
}
