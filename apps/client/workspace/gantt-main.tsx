import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Gantt } from "./Gantt";
import { startGantt } from "./model/gantt-controller";
import { mountScrollbars } from "./model/workspace-scroll";
import "./gantt.css";
import "./model/workspace-scroll.css";

const embedded =
  new URLSearchParams(location.search).get("embedded") === "1" &&
  window.parent !== window;
let bridge;
if (embedded) {
  try {
    bridge = Object.getOwnPropertyDescriptor(
      window.parent,
      "ringsGanttBridge",
    )?.value;
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "SecurityError")
      throw error;
  }
}

if (bridge) {
  document.documentElement.classList.add("planning-embedded");
  const root = createRoot(document.getElementById("root")!);
  flushSync(() => root.render(<Gantt />));
  startGantt(bridge);
  mountScrollbars();
} else {
  location.replace(new URL("./?view=gantt", location.href));
}
