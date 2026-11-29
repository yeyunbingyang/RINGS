import type { CandidateListState, ScheduleSummary, WorkspacePage } from "../workspace-state";

export function startWorkspace(bindings: {
  initialPage?: WorkspacePage;
  updateCandidateList: (list: CandidateListState) => void;
  selectCandidate: (id: string) => void;
  showPage: (page: WorkspacePage) => void;
  updateSummary: (summary: Partial<ScheduleSummary>) => void;
}): Promise<void>;
