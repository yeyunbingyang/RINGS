import type { ScheduleSummary } from "./workspace-state";
export function SummaryCards({ summary }: { summary: ScheduleSummary }) {
  return (
    <>
      <section
        className="stats-row"
        aria-label={summary.isToday ? "今日摘要" : "所选日期摘要"}
      >
        <div className="stat-card">
          <div className="stat-icon green">◷</div>
          <div>
            <div className="stat-label">
              {summary.isToday ? "今日已安排" : "当日已安排"}
            </div>
            <div className="stat-value" id="statPlanned">
              {summary.planned} <span className="stat-unit">项</span>
            </div>
            <div className="stat-meta">时间块与日历事件</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon coral">✓</div>
          <div>
            <div className="stat-label">已完成</div>
            <div className="stat-value" id="statDone">
              {summary.done} <span className="stat-unit">项</span>
            </div>
            <div className="stat-meta">
              <em>持续推进中</em>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">⌁</div>
          <div>
            <div className="stat-label">计划投入</div>
            <div className="stat-value" id="statHours">
              {summary.hours} <span className="stat-unit">小时</span>
            </div>
            <div className="stat-meta">不含休息与日历事件</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber">✳</div>
          <div>
            <div className="stat-label">待安排任务</div>
            <div className="stat-value" id="statUnscheduled">
              {summary.unscheduled} <span className="stat-unit">项</span>
            </div>
            <div className="stat-meta">可拖动到时间线上</div>
          </div>
        </div>
      </section>
      <section className="bottom-summary">
        <div className="summary-card">
          <div className="summary-symbol">◎</div>
          <div>
            <div className="summary-title">当前重点</div>
            <div className="summary-value" id="summaryFocus">
              {summary.focus}
            </div>
          </div>
          <div className="summary-trailing" id="summaryFocusStatus">
            {summary.focusStatus}
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-symbol">↗</div>
          <div>
            <div className="summary-title">本周目标</div>
            <div className="summary-value" id="summaryGoal">
              {summary.goal}
            </div>
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-symbol">✳</div>
          <div>
            <div className="summary-title">习惯进度</div>
            <div className="summary-value" id="summaryHabits">
              {summary.habits}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
export function Schedule({
  active,
  summary,
}: {
  active: boolean;
  summary: ScheduleSummary;
}) {
  return (
    <div className="content" style={{ display: active ? undefined : "none" }}>
      <div className="schedule-sticky-header" id="scheduleStickyHeader">
        <section className="page-heading">
          <div>
            <div className="eyebrow">VISUAL SCHEDULING WORKSPACE</div>
            <h1>把时间留给重要的事。</h1>
            <div className="page-subtitle">
              先看清全局，再安排下一步。每一次行动，都是年轮的一部分。
            </div>
          </div>
          <div className="heading-date">
            <svg viewBox="0 0 24 24">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
              <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17" />
            </svg>
            <span id="todayText">{summary.dateLabel}</span>
          </div>
        </section>
        <section className="quick-actions" aria-label="快速创建">
          <span className="quick-label">快速创建</span>
          <button className="quick-action" data-create="candidate">
            <span className="qa-icon qa-capture">✳</span>捕捉事项
          </button>
          <button className="quick-action" data-create="task">
            <span className="qa-icon qa-task">✓</span>任务
          </button>
          <button className="quick-action" data-create="goal">
            <span className="qa-icon qa-goal">◎</span>目标
          </button>
          <button className="quick-action" data-create="habit">
            <span className="qa-icon qa-habit">↻</span>新建习惯
          </button>
          <button className="quick-action" data-create="event">
            <span className="qa-icon qa-event">◷</span>日历事件
          </button>
        </section>
        <SummaryCards summary={summary} />
      </div>
      <section className="workspace-grid">
        <section className="panel schedule-panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">时间安排</div>
              <div className="panel-description">
                将任务放入时间，让计划变得清晰
              </div>
            </div>
            <div className="panel-header-spacer" />
            <div className="view-switch" role="tablist" aria-label="时间范围">
              <button
                className="active"
                data-view="day"
                id="schedule-day-tab"
                role="tab"
                aria-selected="true"
                aria-controls="scheduleCanvas"
              >
                日
              </button>
              <button
                data-view="week"
                id="schedule-week-tab"
                role="tab"
                aria-selected="false"
                aria-controls="scheduleCanvas"
                tabIndex={-1}
              >
                周
              </button>
              <button
                data-view="month"
                id="schedule-month-tab"
                role="tab"
                aria-selected="false"
                aria-controls="scheduleCanvas"
                tabIndex={-1}
              >
                月
              </button>
              <button
                data-view="year"
                id="schedule-year-tab"
                role="tab"
                aria-selected="false"
                aria-controls="scheduleCanvas"
                tabIndex={-1}
              >
                年
              </button>
            </div>
            <div className="date-controls">
              <button id="prevDate" aria-label="上一个周期">
                ‹
              </button>
              <span className="date-label" id="dateLabel">
                11月17日
              </span>
              <button id="nextDate" aria-label="下一个周期">
                ›
              </button>
              <button className="today" id="goToday">
                今天
              </button>
            </div>
            <button
              className="focus-toggle"
              id="focusSchedule"
              type="button"
              aria-pressed="false"
              title="全屏专注调度"
            >
              {" "}
              <svg
                className="focus-enter-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" />
                <path d="M3 8l6-5M21 8l-6-5M3 16l6 5M21 16l-6 5" opacity=".0" />
              </svg>{" "}
              <svg
                className="focus-exit-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />
              </svg>{" "}
              <span>全屏专注</span>{" "}
            </button>
          </div>
          <div className="timeline-body">
            <div className="timeline-legend">
              <span className="legend-item" id="quickActualLegend" hidden>
                <i className="legend-dot quick-actual-dot" />
                实际执行
              </span>
              <span className="legend-item">
                <i className="legend-dot" />
                计划任务
              </span>
              <span className="legend-item">
                <i className="legend-dot event" />
                日历事件
              </span>
              <span className="legend-item">
                <i className="legend-dot habit" />
                习惯
              </span>
              <span className="legend-item">
                <i className="legend-dot done" />
                已完成
              </span>
              <div className="day-toolbar" id="dayToolbar">
                <button
                  className="secondary-button"
                  id="showAllDay"
                  type="button"
                >
                  全天 · 00:00–24:00
                </button>
                <button
                  className="secondary-button"
                  id="jumpToNow"
                  type="button"
                >
                  回到现在
                </button>
                <button
                  className="primary-button"
                  id="arrangeDayTask"
                  type="button"
                >
                  ＋ 安排任务
                </button>
              </div>
            </div>
            <div
              id="scheduleCanvas"
              role="tabpanel"
              aria-labelledby="schedule-day-tab"
              aria-live="polite"
            />
            <div className="timeline-foot">
              <span id="timelineHint">
                全天 00:00–24:00 · 每格 15 分钟 · 点击或拖入任务
              </span>
            </div>
          </div>
        </section>
        <aside className="panel pool-panel">
          <div className="panel-header pool-panel-header">
            <div>
              <div className="panel-title">调度任务池</div>
            </div>
            <div className="panel-header-spacer" />
            <div className="pool-header-actions">
              <button
                type="button"
                className="pool-add-button"
                id="addTaskFromPoolTop"
              >
                {" "}
                <svg viewBox="0 0 24 24">
                  <path d="M12 5v14M5 12h14" />
                </svg>{" "}
                <span>添加任务</span>{" "}
              </button>
              <span className="count-badge" id="poolCount">
                05
              </span>
            </div>
          </div>
          <section
            id="quickRunningPanel"
            className="quick-running-panel"
            aria-label="正在执行"
            hidden
          />
          <div id="v16RecoveryBanner" className="v16-recovery-banner" hidden>
            <div>
              <strong>检测到上次执行意外中断</strong>
              <p>
                系统已在最后一次可靠保存时间处截断记录，没有把浏览器关闭期间计入专注时间。你可以检查记录并继续执行。
              </p>
              <div className="v16-recovery-list" id="v16RecoveryList" />
            </div>
          </div>
          <div className="pool-tools">
            <select
              className="module-select"
              id="scheduleTaskScope"
              aria-label="调度事项"
            >
              <option value="unscheduled">未安排</option>
              <option value="scheduled">已安排</option>
              <option value="interrupted">已中断</option>
              <option value="habits">习惯</option>
            </select>
            <label className="pool-search">
              {" "}
              <svg viewBox="0 0 24 24">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>{" "}
              <input
                id="poolSearch"
                placeholder="搜索调度事项…"
                aria-label="搜索调度事项"
              />{" "}
            </label>
            <button className="filter-button" id="priorityFilter">
              全部优先级⌄
            </button>
          </div>
          <div className="pool-list" id="poolList" />
          <div className="pool-footer">
            <span>从待调度事项中选择</span>
            <span className="pool-footer-hint" id="schedulePoolHint">
              拖动任务即可安排时间
            </span>
          </div>
        </aside>
      </section>
    </div>
  );
}
