import { Dynamic, getRequestEvent, isServer } from "@solidjs/web";
import { fixtures } from "./fixtures";

const path = () =>
  isServer
    ? new URL(getRequestEvent()?.request.url ?? "http://x/").pathname
    : location.pathname;

export default function App() {
  const name = path().replace(/^\//, "");
  return (
    <main data-fixture={name}>
      <Dynamic
        component={fixtures[name] ?? (() => <p>Unknown fixture {name}</p>)}
      />
    </main>
  );
}
