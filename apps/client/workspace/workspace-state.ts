export const pageNames = {
  home: "调度首页",
  candidate: "候选事项",
  execution: "执行规划",
  "task-management": "任务管理",
  gantt: "甘特图",
  pinned: "挂起事项",
  planning: "执行规划",
  review: "复盘",
  statistics: "统计",
  development: "开发地图",
  settings: "设置",
  trash: "回收站",
};

export type WorkspacePage = keyof typeof pageNames;

export interface ScheduleSummary {
  dateLabel: string;
  isToday: boolean;
  planned: number;
  done: number;
  hours: string;
  unscheduled: number;
  focus: string;
  focusStatus: string;
  goal: string;
  habits: string;
}

export const initialSummary: ScheduleSummary = {
  dateLabel: "",
  isToday: true,
  planned: 0,
  done: 0,
  hours: "0.0",
  unscheduled: 0,
  focus: "暂无待办任务",
  focusStatus: "",
  goal: "本周暂无到期目标",
  habits: "暂无当前周期的习惯",
};

export interface CandidateListState {
  selectedId: string | null;
  rows: {
    id: string;
    title: string;
    category: string;
    context: string;
    status: string;
    created: string;
    tags: { name: string; tone: number }[];
  }[];
}
