export function Timeline() {
  return (
    <section id="ganttView" aria-label="规划时间轴">
      <div className="gantt-toolbar">
        <div className="gantt-filterrow">
          <select id="ganttDirectionFilter" aria-label="按方向筛选">
            <option value="all">全部方向</option>
          </select>
          <select id="ganttStatusFilter" aria-label="按目标状态筛选">
            <option value="all">全部目标状态</option>
            <option value="active">进行中</option>
            <option value="draft">草稿</option>
            <option value="on_hold">暂停</option>
            <option value="completed">已完成</option>
            <option value="cancelled">已取消</option>
            <option value="archived">已归档</option>
          </select>
          <div
            className="gantt-embedded-status"
            id="ganttEmbeddedStatus"
            role="group"
            aria-label="目标状态"
            hidden
          />
          <input
            id="ganttSearch"
            placeholder="搜索目标、阶段或任务…"
            aria-label="搜索甘特图事项"
          />
          <div className="gantt-modes" id="ganttModes">
            <button
              className="active"
              data-gantt-mode="all"
              aria-pressed="true"
            >
              全部层级
            </button>
            <button data-gantt-mode="stage" aria-pressed="false">
              目标＋阶段
            </button>
            <button data-gantt-mode="goal" aria-pressed="false">
              仅目标
            </button>
          </div>
        </div>
        <div className="gantt-navrow">
          <div className="gantt-nav">
            <button
              className="btn small"
              data-gantt-action="prev"
              aria-label="上一段时间"
            >
              ←
            </button>
            <button className="btn small" data-gantt-action="today">
              今天
            </button>
            <button
              className="btn small"
              data-gantt-action="next"
              aria-label="下一段时间"
            >
              →
            </button>
            <b id="ganttRangeLabel" />
          </div>
          <div className="gantt-righttools">
            <div className="gantt-scale" id="ganttScale">
              <button data-gantt-scale="week" aria-pressed="false">
                周
              </button>
              <button
                className="active"
                data-gantt-scale="month"
                aria-pressed="true"
              >
                月
              </button>
              <button data-gantt-scale="quarter" aria-pressed="false">
                季
              </button>
              <button data-gantt-scale="year" aria-pressed="false">
                年
              </button>
            </div>
            <button className="btn small" data-gantt-action="expand">
              展开全部
            </button>
            <button className="btn small" data-gantt-action="collapse">
              收起全部
            </button>
          </div>
        </div>
      </div>
      <div className="gantt-card">
        <div className="gantt-scroll" id="ganttScroll">
          <div className="gantt-chart" id="ganttChart">
            <div className="gantt-header">
              <div className="gantt-labelhead">
                规划事项 <span>日期 / 状态</span>
              </div>
              <div className="gantt-timehead" id="ganttTimeHead" />
            </div>
            <div id="ganttRows" />
          </div>
        </div>
      </div>
      <div className="gantt-unscheduled">
        <div className="gantt-unscheduled-head">
          <b>
            未排期事项 <span id="ganttUnscheduledCount">0</span>
          </b>
          <small>
            将目标 / 阶段补入规划日期，或把正式任务拖入时间轴创建 Plan；不会复制
            Task。
          </small>
        </div>
        <div className="gantt-unscheduled-list" id="ganttUnscheduledList" />
      </div>
      <div className="gantt-footnote">
        <span>拖动条形主体可整体移动；拖动左右边缘可调整起止日期。</span>
        <span>
          行内状态独立显示。时间轴按计划日期、执行记录和截止日期标记。
        </span>
      </div>
    </section>
  );
}

function DeadlineDialog() {
  return (
    <dialog
      className="gantt-deadline-dialog"
      id="modal"
      aria-labelledby="modalTitle"
    >
      <form className="modal" id="modalForm">
        <div className="mhead">
          <b id="modalTitle">编辑任务截止日期</b>
          <button
            type="button"
            className="btn small"
            data-gantt-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="mbody">
          <p id="ganttDeadlineTask" />
          <div className="field">
            <label htmlFor="ganttDeadlineDate">截止日期</label>
            <input type="date" id="ganttDeadlineDate" name="deadline" />
          </div>
        </div>
        <div className="mfoot">
          <button type="button" className="btn" data-gantt-close="">
            取消
          </button>
          <button type="submit" className="btn primary">
            保存
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function Gantt() {
  return (
    <>
      <main className="app">
        <Timeline />
      </main>
      <DeadlineDialog />
      <div className="toast" id="toast" role="status" />
    </>
  );
}
