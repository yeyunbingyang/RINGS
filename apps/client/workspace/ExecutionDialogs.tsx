export function ExecutionCreateBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="executionCreateBackdrop"
      role="dialog"
      aria-modal="true"
    >
      <form className="modal create-modal" id="executionCreateForm">
        <div className="modal-head">
          <div>
            <div className="modal-title" id="executionCreateTitle">
              添加执行事项
            </div>
            <div className="modal-subtitle">先选择类型，再填写对应属性。</div>
          </div>
          <button
            type="button"
            className="modal-close"
            data-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="modal-scroll">
          <div className="field" id="executionCreateTypes">
            <label>执行事项类型</label>
            <div className="module-tabs">
              <button
                type="button"
                className="module-tab active"
                data-new-exec-kind="task"
              >
                普通任务
              </button>
              <button
                type="button"
                className="module-tab"
                data-new-exec-kind="habit"
              >
                习惯
              </button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="execName">名称 *</label>
            <input id="execName" required placeholder="输入名称…" />
          </div>
          <div id="executionSharedContext" />
          <div className="field">
            <label htmlFor="execDescription">说明 / 上下文</label>
            <textarea id="execDescription" placeholder="补充说明（可选）" />
          </div>
          <div id="newTaskFields">
            <div className="form-row">
              <fieldset className="settings-choice-field">
                <legend>优先级</legend>
                <div className="settings-badge-options">
                  <label>
                    <input
                      type="radio"
                      name="execPriority"
                      defaultValue="high"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      高
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="execPriority"
                      defaultValue="medium"
                      defaultChecked
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      中
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="execPriority"
                      defaultValue="low"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      低
                    </span>
                  </label>
                </div>
              </fieldset>
              <div className="field">
                <label htmlFor="execEstimate">预计耗时（分钟）</label>
                <input
                  id="execEstimate"
                  type="number"
                  min="1"
                  defaultValue="45"
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="execDeadline">截止日期（可选）</label>
              <input id="execDeadline" type="date" />
            </div>
            <div className="field">
              <label>子任务（可选）</label>
              <div id="execSubtasks" />
              <button
                type="button"
                className="inline-add-button"
                id="addExecSubtask"
              >
                ＋ 添加子任务
              </button>
            </div>
            <p className="field-hint">
              默认暂不安排。保存后进入调度首页的未安排任务池。
            </p>
          </div>
          <div id="newHabitFields" style={{ display: "none" }}>
            <div className="form-row">
              <div className="field">
                <label htmlFor="habitFrequency">重复周期</label>
                <select id="habitFrequency">
                  <option>每天</option>
                  <option>每周</option>
                  <option>工作日</option>
                  <option>自定义</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="habitTarget">量词目标</label>
                <input
                  id="habitTarget"
                  type="number"
                  min="0.1"
                  step="0.1"
                  defaultValue="30"
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="habitUnit">目标单位</label>
              <input
                id="habitUnit"
                defaultValue="分钟"
                placeholder="分钟 / 公里 / 个…"
              />
            </div>
            <div className="field">
              <label>行为步骤（可选）</label>
              <div id="habitSteps" />
              <button
                type="button"
                className="inline-add-button"
                id="addHabitStep"
              >
                ＋ 添加行为步骤
              </button>
            </div>
          </div>
        </div>
        <div className="modal-actions">
          <div className="modal-footer-note">
            普通任务与习惯保留独立业务属性。
          </div>
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button type="submit" className="primary-button">
            保存
          </button>
        </div>
      </form>
    </div>
  );
}

export function QuickDispatchBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="quickDispatchBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickDispatchTitle"
    >
      <section className="modal">
        <div className="modal-head">
          <div className="modal-title" id="quickDispatchTitle">
            选择开始方式
          </div>
          <button
            type="button"
            className="modal-close"
            data-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="field" id="quickDispatchMessage" />
        <div className="modal-actions">
          <button type="button" className="secondary-button" data-close="">
            暂不开始
          </button>
          <button
            type="button"
            className="secondary-button"
            id="quickDispatchSwitch"
          >
            暂停当前并开始
          </button>
          <button
            type="button"
            className="primary-button"
            id="quickDispatchParallel"
          >
            并行开始
          </button>
        </div>
      </section>
    </div>
  );
}

export function PlanBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="planBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="planTitle"
    >
      <form className="modal" id="planForm">
        <div className="modal-head">
          <div className="modal-title" id="planTitle">
            安排任务
          </div>
          <button
            type="button"
            className="modal-close"
            data-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="field">
          <label htmlFor="planTask">选择任务</label>
          <select id="planTask" required />
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="planDate">安排日期</label>
            <input
              id="planDate"
              type="date"
              defaultValue="2026-11-17"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="planTime">开始时间</label>
            <input id="planTime" type="time" defaultValue="14:00" required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="planDuration">计划时长（分钟）</label>
          <input
            id="planDuration"
            type="number"
            min="1"
            step="1"
            defaultValue="45"
            required
          />
        </div>
        <div
          style={{
            fontSize: "var(--text-caption)",
            color: "var(--muted)",
            lineHeight: "1.6",
          }}
        >
          安排只会创建或调整 Plan，不会创建重复 Task，也不会自动修改 Deadline。
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button danger"
            id="deletePlanButton"
            style={{ display: "none", marginRight: "auto" }}
          >
            取消此安排
          </button>
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button type="submit" className="primary-button">
            确认安排
          </button>
        </div>
      </form>
    </div>
  );
}

export function FocusOverlay() {
  return (
    <div
      className="focus-overlay"
      id="focusOverlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focusTaskTitle"
    >
      <div className="focus-shell">
        <main className="focus-main">
          <div className="focus-topbar">
            <span className="focus-brand">RINGS · WORK SESSION</span>
            <span className="focus-status-note" id="focusStatusNote">
              进行中
            </span>
            <div className="focus-top-spacer" />
            <button
              className="focus-side-toggle focus-close"
              id="focusContextToggle"
              type="button"
            >
              工作上下文
            </button>
            <button className="focus-close" id="focusExitButton" type="button">
              退出专注
            </button>
          </div>
          <div className="focus-content">
            <section className="focus-card focus-center">
              <div className="focus-eyebrow">CURRENT TASK</div>
              <div className="focus-task-title" id="focusTaskTitle">
                当前执行任务
              </div>
              <div className="focus-task-meta" id="focusTaskMeta" />
              <div className="focus-timer" id="focusTimer">
                00m 00s
              </div>
              <div className="focus-control-row">
                <button
                  className="focus-primary"
                  id="focusPauseButton"
                  type="button"
                >
                  中断专注
                </button>
                <button id="focusCompleteButton" type="button">
                  完成任务
                </button>
                <button
                  className="focus-warn"
                  id="focusBlockedButton"
                  type="button"
                >
                  标记阻塞
                </button>
                <button
                  className="focus-danger"
                  id="focusCancelButton"
                  type="button"
                >
                  取消任务
                </button>
                <button
                  className="focus-danger"
                  id="focusAbandonButton"
                  type="button"
                >
                  废弃任务
                </button>
              </div>
              <div className="focus-accuracy">
                <span>时间记录：</span>
                <button
                  type="button"
                  data-focus-accuracy="exact"
                  className="active"
                >
                  精确
                </button>
                <button type="button" data-focus-accuracy="approx">
                  大概
                </button>
                <button type="button" data-focus-accuracy="unknown">
                  不记录
                </button>
              </div>
              <div
                className="field-hint"
                id="focusTimingHint"
                style={{
                  marginTop: "12px",
                  maxWidth: "560px",
                  textAlign: "center",
                }}
              >
                计划时间仅作为参考；完成后系统会根据实际记录判断提前 / 按时 /
                超时。
              </div>
            </section>
          </div>
        </main>
        <aside className="focus-side" id="focusSide">
          <div className="focus-side-head">
            <div>
              <strong>Work Context · 当前任务</strong>
              <span id="focusContextSubtitle">上下文、资料与下一步</span>
            </div>
            <button
              className="focus-close focus-side-close"
              id="focusSideClose"
              type="button"
            >
              关闭
            </button>
          </div>
          <div className="focus-side-body">
            <section className="context-block">
              <div className="context-label">当前任务</div>
              <div className="context-title" id="focusContextTask" />
              <div className="context-copy" id="focusContextTaskNote" />
              <div className="context-actions">
                <button className="primary" id="focusEditTask" type="button">
                  快速编辑
                </button>
                <button id="focusRescheduleTask" type="button">
                  调整安排
                </button>
              </div>
            </section>
            <section className="context-block">
              <div className="context-label">关联上下文</div>
              <div className="context-copy" id="focusRelatedContext">
                暂无关联上下文。
              </div>
            </section>
            <section className="context-block">
              <div className="context-label">接续队列</div>
              <div className="context-copy" style={{ marginBottom: "8px" }}>
                把已经确认执行的 Task
                加入队列。完成当前任务后，可选择立即接续；不会自动改动日程。
              </div>
              <label className="focus-auto-continue">
                <input type="checkbox" id="focusAutoContinue" />
                <span>
                  <strong>自动接续</strong>
                  <small>当前任务完成后，自动启动队列第一项</small>
                </span>
              </label>
              <div className="focus-queue-heading">
                <strong>已排入队列</strong>
                <span id="focusQueueCount">0 项</span>
              </div>
              <div className="focus-task-list" id="focusCandidateTasks" />
              <div className="focus-queue-heading focus-queue-suggest-heading">
                <strong>可加入的未安排任务</strong>
                <span>正式 Task</span>
              </div>
              <div className="focus-task-list" id="focusAvailableTasks" />
              <div className="context-actions">
                <button className="primary" id="focusNewTask" type="button">
                  ＋ 新建任务
                </button>
                <button id="focusNewCandidate" type="button">
                  ＋ 捕捉候选事项
                </button>
              </div>
            </section>
            <section className="context-block">
              <div className="context-label">资料与文件</div>
              <div className="context-copy" id="focusMaterials" />
            </section>
            <section className="context-block v16-session-section">
              <div className="context-label">执行时间线 · Session</div>
              <div className="v16-session-summary" id="focusSessionSummary" />
              <div className="v16-session-list" id="focusSessionTimeline" />
              <div className="v16-session-note">
                每段专注独立记录；暂停、退出或异常中断不会把离线时间计入实际耗时。跨天记录按真实日期展示。
              </div>
            </section>
            <section className="context-block">
              <div className="context-label">即时记录</div>
              <textarea
                className="focus-thought"
                id="focusThought"
                placeholder="记录一个问题、决定、灵感或下一步…"
              />
              <div className="context-actions">
                <button className="primary" id="saveFocusThought" type="button">
                  保存到任务上下文
                </button>
              </div>
              <div
                className="context-copy"
                id="focusRecentThoughts"
                style={{ marginTop: "8px" }}
              />
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function FocusHandoffBackdrop() {
  return (
    <div
      className="modal-backdrop focus-handoff-backdrop"
      id="focusHandoffBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focusHandoffTitle"
    >
      <section className="modal focus-handoff-modal">
        <div className="modal-head">
          <div>
            <div className="modal-title" id="focusHandoffTitle">
              当前任务已完成
            </div>
            <div className="modal-subtitle">
              选择接下来要做的事。原有时间安排不会自动移动。
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            id="focusHandoffClose"
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="modal-scroll">
          <div className="focus-handoff-complete">
            <span>✓</span>
            <div>
              <strong id="focusHandoffCompletedTitle">任务已完成</strong>
              <small id="focusHandoffCompletedMeta">执行记录已保存</small>
            </div>
          </div>
          <div className="field-label-compact">接续队列</div>
          <div id="focusHandoffList" className="focus-handoff-list" />
          <div className="focus-handoff-note">
            如果现在不继续，可以结束本次专注。队列会保留在刚完成任务的 Work
            Context 中。
          </div>
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            id="focusHandoffEnd"
          >
            结束专注
          </button>
          <button
            type="button"
            className="primary-button"
            id="focusHandoffStart"
            disabled
          >
            开始下一项
          </button>
        </div>
      </section>
    </div>
  );
}

export function EventEndBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="eventEndBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eventEndTitle"
    >
      <form className="modal create-modal event-edit-modal" id="eventEndForm">
        <div className="modal-head">
          <div>
            <div className="modal-title" id="eventEndTitle">
              补充日历事件结束时间
            </div>
            <div className="modal-subtitle" id="eventEndSubtitle">
              结束后再补录实际结束时间即可。
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            data-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="modal-scroll">
          <input type="hidden" id="editingEventId" />
          <div id="editEventSharedContext" />
          <div className="field">
            <label htmlFor="eventEditName">事件名称 *</label>
            <input id="eventEditName" maxLength={120} required />
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="eventEndEditDate">事件日期</label>
              <input id="eventEndEditDate" type="date" required />
            </div>
            <div className="field">
              <label htmlFor="eventEndEditStart">开始时间</label>
              <input id="eventEndEditStart" type="time" required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="eventEndEditTime">实际结束时间</label>
            <input id="eventEndEditTime" type="time" />
          </div>
          <div className="field">
            <label htmlFor="eventEditNote">上下文 · 备注</label>
            <textarea id="eventEditNote" />
          </div>
        </div>
        <div className="modal-actions">
          <div className="modal-footer-note">结束时间可在事件结束后确认。</div>
          <button
            type="button"
            className="secondary-button danger"
            id="deleteEventButton"
          >
            删除事件
          </button>
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button type="submit" className="primary-button">
            保存修改
          </button>
        </div>
      </form>
    </div>
  );
}

export function TaskEditBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="taskEditBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="taskEditTitle"
    >
      <form className="modal create-modal task-edit-modal" id="taskEditForm">
        <div className="modal-head">
          <div className="create-head-copy">
            <div className="modal-title" id="taskEditTitle">
              快速编辑任务
            </div>
            <div className="modal-subtitle">
              直接修改任务池中的任务，不需要重新创建。
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            data-close=""
            aria-label="关闭"
          >
            ×
          </button>
        </div>
        <div className="modal-scroll">
          <div className="field">
            <span className="choice-label" id="editGoalLabel">
              所属目标（可选）
            </span>
            <div
              className="goal-choices"
              id="editGoalChoices"
              role="group"
              aria-labelledby="editGoalLabel"
            />
            <input type="hidden" id="editGoal" />
          </div>
          <div className="field" id="editStageField" hidden>
            <span className="choice-label" id="editStageLabel">
              所属阶段（可选）
            </span>
            <div
              className="goal-choices"
              id="editStageChoices"
              role="group"
              aria-labelledby="editStageLabel"
            />
            <input type="hidden" id="editStage" />
          </div>
          <input type="hidden" id="editingTaskId" />
          <div className="field">
            <label htmlFor="editTaskName">任务名称 *</label>
            <input
              id="editTaskName"
              maxLength={120}
              required
              placeholder="输入任务名称…"
            />
          </div>
          <div id="editTaskSharedContext" />
          <div className="form-row">
            <div className="field">
              <label htmlFor="editTaskCollection">所属 Collection</label>
              <select id="editTaskCollection">
                <option value="工作 / RINGS">工作 / RINGS</option>
                <option value="个人成长">个人成长</option>
                <option value="生活事务">生活事务</option>
                <option value="学习研究">学习研究</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="editTaskEstimate">预计时长（分钟）</label>
              <input
                id="editTaskEstimate"
                type="number"
                min="1"
                step="1"
                defaultValue="45"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="editTaskDeadline">Deadline（可选）</label>
              <input id="editTaskDeadline" type="date" />
            </div>
          </div>
          <div className="form-fixed-choices">
            <fieldset className="settings-choice-field">
              <legend>优先级</legend>
              <div className="settings-badge-options">
                <label>
                  <input
                    type="radio"
                    name="editTaskPriority"
                    defaultValue="high"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    高
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="editTaskPriority"
                    defaultValue="medium"
                    defaultChecked
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    中
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="editTaskPriority"
                    defaultValue="low"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    低
                  </span>
                </label>
              </div>
            </fieldset>
          </div>
          <section className="candidate-section">
            <div className="candidate-section-head">
              <div>
                <div className="candidate-section-title">子任务（可选）</div>
                <div className="candidate-section-help">
                  可以直接调整任务步骤的名称和顺序
                </div>
              </div>
              <button
                type="button"
                className="inline-add-button"
                id="addEditTaskSubtask"
              >
                ＋ 添加子任务
              </button>
            </div>
            <div className="repeat-list" id="editTaskSubtasks">
              <div className="list-empty-hint">
                还没有子任务，可以稍后拆分。
              </div>
            </div>
          </section>
          <section className="candidate-section">
            <div className="candidate-section-head">
              <div>
                <div className="candidate-section-title">上下文 · 备注</div>
                <div className="candidate-section-help">
                  记录任务背景、执行说明或需要注意的信息
                </div>
              </div>
            </div>
            <textarea
              className="candidate-context-textarea"
              id="editTaskNote"
              aria-label="任务备注"
              placeholder="补充任务背景或执行说明……"
            />
          </section>
        </div>
        <div className="modal-actions">
          <div className="modal-footer-note">
            修改会立即更新任务池中的卡片。
          </div>
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button type="submit" className="primary-button">
            保存修改
          </button>
        </div>
      </form>
    </div>
  );
}
