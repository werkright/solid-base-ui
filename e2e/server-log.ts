import { readFileSync } from "node:fs";
import { serverLog } from "./playwright.config";

const problem = /\[[A-Z_]+\] |Error:|is not defined|Internal server error/;

export default function checkServerLog() {
  const lines = readFileSync(serverLog, "utf8")
    .split("\n")
    .filter((line) => problem.test(line));
  if (lines.length)
    throw new Error(
      `The SSR server logged problems:\n${[...new Set(lines)].slice(0, 20).join("\n")}`,
    );
}
