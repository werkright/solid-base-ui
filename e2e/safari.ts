// Real Safari smoke run over safaridriver (Playwright only drives its own WebKit build).
// Usage: SAFARI="Safari" | "Safari Technology Preview" bun e2e/safari.ts
import { spawn } from "node:child_process";
import { remote } from "webdriverio";

const port = Number(process.env.E2E_PORT ?? 4173);
const base = `http://localhost:${port}`;
const server = spawn("bunx", ["vite", "--config", "e2e/app/vite.config.ts", "--bypass-lock"], {
  env: { ...process.env, E2E_PORT: String(port) },
  stdio: "ignore",
});
const failures: string[] = [];
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
  if (!ok) failures.push(name);
};

try {
  for (let i = 0; i < 60; i++) {
    if (
      await fetch(`${base}/button`).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await Bun.sleep(1000);
  }
  // First Safari sessions on CI sometimes never become ready, so retry the session.
  let browser: Awaited<ReturnType<typeof remote>> | undefined;
  for (let attempt = 0; attempt < 3 && !browser; attempt++)
    browser = await remote({
      logLevel: "warn",
      // Safari 27 implements only part of WebDriver BiDi, classic WebDriver is reliable.
      capabilities: {
        browserName: process.env.SAFARI ?? "Safari",
        "wdio:enforceWebDriverClassic": true,
      },
    }).catch((error) => {
      console.log(`session attempt ${attempt + 1} failed: ${error}`);
      return undefined;
    });
  if (!browser) throw new Error("no Safari session");

  const logs = () => browser.execute(() => Reflect.get(window, "__logs"));
  const popoverOpen = (selector: string) =>
    browser.execute(
      (s) =>
        document
          .querySelector(s)
          ?.closest("[popover]")
          ?.matches(":popover-open") ?? false,
      selector,
    );

  await browser.url(`${base}/button`);
  await browser.$("#plain").click();
  check("button click", (await browser.$("#plain").getText()) === "Clicked 1");
  await browser.$("#soft").click();
  check(
    "focusableWhenDisabled blocks onClick",
    (await browser.$("#plain").getText()) === "Clicked 1",
  );
  check("button page logs nothing", JSON.stringify(await logs()) === "[]");

  await browser.url(`${base}/menu`);
  await browser.$("#trigger").click();
  await browser.pause(300);
  check("menu opens", await popoverOpen("#menu"));
  check(
    "menu data-side",
    (await browser.$("#menu").getAttribute("data-side")) === "bottom",
  );
  await browser.keys("Escape");
  await browser.pause(400);
  check("Escape closes", !(await popoverOpen("#menu")));
  check(
    "focus returns to trigger",
    await browser.execute(
      () => document.activeElement === document.getElementById("trigger"),
    ),
  );
  await browser.keys("Enter");
  await browser.pause(300);
  check(
    "keyboard open focuses first item",
    await browser.execute(
      () => document.activeElement?.textContent?.trim() === "Profile",
    ),
  );
  await browser.keys("ArrowDown");
  await browser.keys("Enter");
  await browser.pause(300);
  check(
    "item press runs onClick",
    (await browser.$("#picked").getText()) === "billing",
  );
  check("menu page logs nothing", JSON.stringify(await logs()) === "[]");

  await browser.deleteSession();
} catch (error) {
  failures.push(String(error));
  console.log(String(error));
} finally {
  server.kill();
}

if (failures.length) {
  console.log(`${failures.length} failed`);
  process.exit(1);
}
