import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Workspace } from "./Workspace";
import { startWorkspace } from "./model/workspace-controller";
import { mountScrollbars } from "./model/workspace-scroll";
import {
  initialSummary,
  type CandidateListState,
  type WorkspacePage,
} from "./workspace-state";
import "./workspace.css";
import "./model/workspace-scroll.css";

const root = createRoot(document.getElementById("root")!);
let page: WorkspacePage | null = null;
let candidates: CandidateListState | null = null;
let summary = initialSummary;
const initialPage =
  new URLSearchParams(location.search).get("view") === "gantt"
    ? "gantt"
    : undefined;

function render() {
  root.render(
    <Workspace page={page} summary={summary} candidates={candidates} />,
  );
}

// The existing calendar and form controllers attach to the mounted page nodes.
flushSync(render);
mountScrollbars();
void startWorkspace({
  initialPage,
  showPage(nextPage) {
    if (nextPage === page) return;
    page = nextPage;
    const url = new URL(location.href);
    if (nextPage === "gantt") url.searchParams.set("view", "gantt");
    else if (url.searchParams.get("view") === "gantt")
      url.searchParams.delete("view");
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
    // The controller measures the visible page and focuses elements after navigation.
    flushSync(render);
  },
  updateCandidateList(list) {
    candidates = list;
    render();
  },
  selectCandidate(id) {
    if (candidates) {
      candidates = { ...candidates, selectedId: id };
      render();
    }
  },
  updateSummary(nextSummary) {
    summary = { ...summary, ...nextSummary };
    render();
  },
}).catch((error: unknown) => console.error("RINGS 启动失败", error));
