import { CandidateDetailBackdrop, CreateBackdrop } from "./CaptureDialogs";
import {
  EventEndBackdrop,
  ExecutionCreateBackdrop,
  FocusHandoffBackdrop,
  FocusOverlay,
  PlanBackdrop,
  QuickDispatchBackdrop,
  TaskEditBackdrop,
} from "./ExecutionDialogs";
import {
  DirectionGoalBackdrop,
  PlanningDirectionBackdrop,
  StageEditBackdrop,
  StageLinkBackdrop,
} from "./PlanningDialogs";
import { Schedule } from "./Schedule";
import { DeleteConfirmBackdrop, Toast } from "./WorkspaceFeedback";
import {
  Candidates,
  DevelopmentMap,
  PinnedItems,
  Planning,
  Review,
  Settings,
  Statistics,
  Trash,
} from "./WorkspacePages";
import { Sidebar, Toolbar } from "./WorkspaceShell";
import { pageNames, type CandidateListState, type ScheduleSummary, type WorkspacePage } from "./workspace-state";

const sidebar = <Sidebar showServiceControls={import.meta.env.PROD} />;
const dialogs = (
  <>
    <ExecutionCreateBackdrop />
    <CandidateDetailBackdrop />
    <PlanningDirectionBackdrop />
    <DirectionGoalBackdrop />
    <StageEditBackdrop />
    <StageLinkBackdrop />
    <CreateBackdrop />
    <QuickDispatchBackdrop />
    <PlanBackdrop />
    <FocusOverlay />
    <FocusHandoffBackdrop />
    <DeleteConfirmBackdrop />
    <Toast />
    <EventEndBackdrop />
    <TaskEditBackdrop />
  </>
);

export function Workspace({ page, summary, candidates }: {
  page: WorkspacePage | null;
  summary: ScheduleSummary;
  candidates: CandidateListState | null;
}) {
  const planningActive = ["planning", "execution", "task-management", "gantt"].includes(page ?? "home");

  return (
    <>
      <div className="app">
        {sidebar}
        <main className="main">
          <Toolbar title={page ? pageNames[page] ?? page : "可视化调度"} />
          <Schedule active={page === null || page === "home"} summary={summary} />
          <Candidates active={page === "candidate"} list={candidates} />
          <Settings active={page === "settings"} />
          <PinnedItems active={page === "pinned"} />
          <Trash active={page === "trash"} />
          <Planning active={planningActive} />
          <DevelopmentMap active={page === "development"} />
          <Review active={page === "review"} />
          <Statistics active={page === "statistics"} />
        </main>
      </div>
      {dialogs}
    </>
  );
}
