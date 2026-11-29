import { StopService } from "./StopService";
import { WorkspaceSaveStatus } from "./WorkspaceSaveStatus";
export function Sidebar({
  showServiceControls,
}: {
  showServiceControls: boolean;
}) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r="8.5"
              stroke="#fff"
              strokeWidth="1.35"
              opacity=".95"
            />
            <circle
              cx="12"
              cy="12"
              r="5.4"
              stroke="#fff"
              strokeWidth="1.25"
              opacity=".82"
            />
            <circle cx="12" cy="12" r="2.25" fill="#fff" />
            <path
              d="M17.9 6.1l2-2"
              stroke="#d7e7d9"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="brand-copy">
          <div className="brand-name">RINGS</div>
          <div className="brand-sub">GROW WITH TIME</div>
        </div>
      </div>
      <nav className="nav" aria-label="主导航">
        <button
          className="nav-item active"
          data-nav="调度首页"
          data-page="home"
        >
          {" "}
          <svg viewBox="0 0 24 24">
            <rect x="3.5" y="4" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="4" width="7" height="4" rx="1.3" />
            <rect x="13.5" y="10" width="7" height="10" rx="1.5" />
            <rect x="3.5" y="13" width="7" height="7" rx="1.5" />
          </svg>
          <span>调度首页</span>{" "}
        </button>
        <button className="nav-item" data-nav="候选事项" data-page="candidate">
          {" "}
          <svg viewBox="0 0 24 24">
            <path d="M5 5.5h14M5 12h14M5 18.5h8" />
            <circle cx="3.5" cy="5.5" r=".7" fill="currentColor" />
            <circle cx="3.5" cy="12" r=".7" fill="currentColor" />
            <circle cx="3.5" cy="18.5" r=".7" fill="currentColor" />
          </svg>
          <span>候选事项</span>
          <span className="nav-count" id="candidateNavCount">
            12
          </span>{" "}
        </button>
        <button className="nav-item" data-nav="执行规划" data-page="planning">
          {" "}
          <svg viewBox="0 0 24 24">
            <path d="M4 19.5V5m0 14.5h16" />
            <path d="M7 16l4-4 3 2 5-7" />
            <circle cx="19" cy="7" r="1.4" />
          </svg>
          <span>执行规划</span>{" "}
        </button>
        <button
          className="nav-item"
          data-nav="任务管理"
          data-page="task-management"
        >
          {" "}
          <svg viewBox="0 0 24 24">
            <path d="m3.5 6.5 1.8 1.8L8 5.5m-4.5 6.5 1.8 1.8L8 11M11 7h9m-9 5.5h9m-9 5.5h9" />
            <rect x="3.5" y="16" width="4" height="4" rx="1" />
          </svg>
          <span>任务管理</span>{" "}
        </button>
        <button className="nav-item" data-nav="甘特图" data-page="gantt">
          {" "}
          <svg viewBox="0 0 24 24">
            <path d="M4 5v14.5h16" />
            <rect x="7" y="6" width="7" height="3" rx="1" />
            <rect x="10" y="11" width="9" height="3" rx="1" />
            <path d="M15 16.5h5" />
          </svg>
          <span>甘特图</span>{" "}
        </button>
        <button className="nav-item" data-nav="复盘" data-page="review">
          {" "}
          <svg viewBox="0 0 24 24">
            <path d="M8 5H5v15h14V5h-3M8 3h8v4H8zM8 11h8M8 15h6" />
          </svg>
          <span>复盘</span>{" "}
        </button>
        <button className="nav-item" data-nav="统计" data-page="statistics">
          {" "}
          <svg viewBox="0 0 24 24">
            <path d="M4 19V5m0 14h16" />
            <rect x="7" y="11" width="2.8" height="5" rx=".7" />
            <rect x="11.2" y="7" width="2.8" height="9" rx=".7" />
            <rect x="15.4" y="9" width="2.8" height="7" rx=".7" />
          </svg>
          <span>统计</span>{" "}
        </button>
        <button
          className="nav-item"
          data-nav="开发地图"
          data-page="development"
        >
          <svg viewBox="0 0 24 24">
            <rect x="3" y="3" width="7" height="6" rx="1.5" />
            <rect x="14" y="15" width="7" height="6" rx="1.5" />
            <path d="M6.5 9v6a3 3 0 0 0 3 3H14" />
          </svg>
          <span>开发地图</span>
        </button>
        <button className="nav-item" data-nav="设置" data-page="settings">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3" />
            <path d="M19 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L13.6 2h-3.2L10 5.1A7.5 7.5 0 0 0 7.4 6.6l-2.4-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 3.1h3.2l.4-3.1a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4z" />
          </svg>
          <span>设置</span>
        </button>
        <button className="nav-item" data-nav="回收站" data-page="trash">
          <svg viewBox="0 0 24 24">
            <path d="M4 6h16M9 6V4h6v2M7 6l1 14h8l1-14M10 10v6m4-6v6" />
          </svg>
          <span>回收站</span>
        </button>
      </nav>
      <section id="pinnedStages" aria-label="挂起事项">
        <button
          type="button"
          className="nav-item secondary-button pinned-stage-toggle"
          data-page="pinned"
          aria-label="挂起事项"
          aria-controls="pinnedPage"
        >
          {" "}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="5" width="16" height="14" rx="2" />
            <path d="M10 9v6m4-6v6" />
          </svg>{" "}
          <span className="pinned-stage-label">挂起事项</span>
          <span
            className="pinned-stage-count"
            aria-hidden="true"
            title="挂起卡片数"
          >
            0
          </span>{" "}
        </button>
      </section>
      <div className="sidebar-bottom">
        <WorkspaceSaveStatus />
        <div className="sidebar-note">
          <div className="note-top">
            <span className="note-dot" /> 年轮 · 持续积累
          </div>
          <p>把重要的事情放进时间，让每一次行动都留下成长的痕迹。</p>
        </div>
        <nav className="sidebar-shortcuts" aria-label="侧栏底部入口" />
      </div>
      {showServiceControls && <StopService />}
    </aside>
  );
}
export function Toolbar({ title }: { title: string }) {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        工作空间 <span style={{ color: "#c3cbc3", margin: "0 7px" }}>/</span>{" "}
        <strong>{title}</strong>
      </div>
      <div className="top-spacer" />
      <label className="searchbox">
        {" "}
        <svg viewBox="0 0 24 24">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </svg>{" "}
        <input
          id="globalSearch"
          placeholder="搜索任务、目标或事项…"
          aria-label="搜索"
        />{" "}
        <kbd>⌘ K</kbd>{" "}
      </label>
      <div id="topbarCustomAnchor" />
      <details className="top-action-more" id="topActionMore" hidden>
        <summary className="secondary-button">更多</summary>
        <div className="top-action-more-panel" />
      </details>
      <button
        className="icon-button"
        id="openTopSettings"
        title="自定义导航与快捷按钮"
      >
        ☷
      </button>
      <button className="primary-button" id="topCreate">
        {" "}
        <svg viewBox="0 0 24 24">
          <path d="M12 5v14M5 12h14" />
        </svg>{" "}
        新建{" "}
      </button>
    </header>
  );
}
