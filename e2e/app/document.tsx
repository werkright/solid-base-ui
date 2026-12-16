import { HydrationScript } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import "./fixtures.css";

// Console errors and warnings are recorded for the specs, the same way in every browser.
const recorder = `window.__logs=[];for(const level of ["error","warn"]){const original=console[level];console[level]=(...args)=>{window.__logs.push(level+": "+args.map(String).join(" "));original.apply(console,args)}}addEventListener("error",(event)=>window.__logs.push("error: "+event.message));`;

export default function Document(props: ParentProps) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script>{recorder}</script>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
