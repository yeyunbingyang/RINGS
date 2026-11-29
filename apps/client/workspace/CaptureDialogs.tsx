export function CandidateDetailBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="candidateDetailBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidateDetailTitle"
    >
      <form className="modal candidate-detail-modal" id="candidateDetailForm">
        <div className="modal-head">
          <div>
            <div className="modal-title" id="candidateDetailTitle">
              编辑候选事项
            </div>
            <div className="modal-subtitle">
              先整理上下文与资料，再决定保留、归档或转为正式事项。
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
        <div className="candidate-edit-toolbar">
          <input type="hidden" id="candidateDetailId" />
          <div className="field">
            <label htmlFor="candidateDetailName">标题 *</label>
            <input
              id="candidateDetailName"
              required
              maxLength={120}
              placeholder="输入候选事项标题…"
            />
          </div>
          <div
            className="module-tabs candidate-edit-tabs"
            role="tablist"
            aria-label="编辑分组"
          >
            <button
              type="button"
              className="module-tab active"
              role="tab"
              id="candidate-edit-tab-basics"
              aria-controls="candidate-edit-panel-basics"
              aria-selected="true"
              tabIndex={0}
            >
              基础信息
            </button>
            <button
              type="button"
              className="module-tab"
              role="tab"
              id="candidate-edit-tab-resources"
              aria-controls="candidate-edit-panel-resources"
              aria-selected="false"
              tabIndex={-1}
            >
              清单
            </button>
          </div>
        </div>
        <div className="modal-scroll">
          <div
            id="candidate-edit-panel-basics"
            role="tabpanel"
            aria-labelledby="candidate-edit-tab-basics"
          >
            <section className="candidate-detail-section">
              <div className="candidate-detail-meta-grid">
                <div className="field">
                  <span
                    className="candidate-edit-field-label"
                    id="candidateEditCategoryLabel"
                  >
                    分类
                  </span>
                  <input type="hidden" id="candidateDetailType" />
                  <details
                    className="candidate-edit-category"
                    id="candidateEditCategory"
                  >
                    <summary
                      id="candidateEditCategoryTrigger"
                      aria-labelledby="candidateEditCategoryLabel candidateEditCategoryTrigger"
                    />
                    <div className="candidate-edit-menu">
                      <input
                        type="search"
                        id="candidateEditCategorySearch"
                        placeholder="搜索分类…"
                        aria-label="搜索分类"
                      />
                      <div
                        id="candidateEditCategoryOptions"
                        role="group"
                        aria-label="分类选项"
                      />
                      <p
                        className="list-empty-hint"
                        id="candidateEditCategoryEmpty"
                        hidden
                      >
                        没有匹配的分类。
                      </p>
                    </div>
                  </details>
                </div>
                <div className="field">
                  <fieldset className="settings-choice-field">
                    <legend>状态</legend>
                    <div className="settings-badge-options">
                      <label>
                        <input
                          type="radio"
                          name="candidateDetailStatus"
                          defaultValue="待整理"
                          defaultChecked
                        />
                        <span>
                          <i className="badge-choice-mark" aria-hidden="true">
                            ✓
                          </i>
                          待整理
                        </span>
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="candidateDetailStatus"
                          defaultValue="已保留"
                        />
                        <span>
                          <i className="badge-choice-mark" aria-hidden="true">
                            ✓
                          </i>
                          已保留
                        </span>
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="candidateDetailStatus"
                          defaultValue="已转化"
                        />
                        <span>
                          <i className="badge-choice-mark" aria-hidden="true">
                            ✓
                          </i>
                          已转化
                        </span>
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="candidateDetailStatus"
                          defaultValue="已归档"
                        />
                        <span>
                          <i className="badge-choice-mark" aria-hidden="true">
                            ✓
                          </i>
                          已归档
                        </span>
                      </label>
                    </div>
                  </fieldset>
                </div>
              </div>
            </section>
            <div id="candidateDetailTagOptions" />
            <section className="candidate-detail-section">
              <div className="candidate-detail-section-head">
                <div>
                  <label
                    className="candidate-detail-section-title"
                    htmlFor="candidateDetailContext"
                  >
                    备注
                  </label>
                  <div className="candidate-detail-section-help">
                    记录为什么保存、来源背景、你的判断、后续需要关注的内容。
                  </div>
                </div>
              </div>
              <div className="field">
                <textarea
                  id="candidateDetailContext"
                  className="candidate-detail-context"
                  placeholder="例如：为什么值得保留？来自哪里？后续准备怎么判断？"
                />
              </div>
              <div className="field">
                <label htmlFor="candidateDetailSource">
                  来源 / 触发点（可选）
                </label>
                <input
                  id="candidateDetailSource"
                  className="candidate-source-input"
                  placeholder="例如：网页、会议、聊天、项目评审、临时想到…"
                />
              </div>
            </section>
          </div>
          <div
            id="candidate-edit-panel-resources"
            role="tabpanel"
            aria-labelledby="candidate-edit-tab-resources"
            hidden
          >
            <div id="candidateDetailChecklist" />
          </div>
        </div>
        <div className="modal-actions candidate-edit-footer">
          <div className="candidate-edit-actions">
            <details className="candidate-edit-action">
              <summary>转为…</summary>
              <div className="candidate-edit-menu">
                <button type="button" id="convertCandidateTask">
                  转为任务
                </button>
                <button type="button" id="convertCandidateGoal">
                  转为目标
                </button>
                <button type="button" id="convertCandidateEvent">
                  转为日历事件
                </button>
              </div>
            </details>
            <details className="candidate-edit-action">
              <summary>更多操作</summary>
              <div className="candidate-edit-menu">
                <button type="button" id="archiveCandidateDetail">
                  归档
                </button>
                <button
                  type="button"
                  className="danger"
                  id="deleteCandidateDetail"
                >
                  删除
                </button>
              </div>
            </details>
          </div>
          <div className="candidate-edit-actions">
            <button type="button" className="secondary-button" data-close="">
              关闭
            </button>
            <button type="submit" className="primary-button">
              保存修改
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function CreateBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="createBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="createTitle"
    >
      <form className="modal create-modal" id="createForm">
        <div className="modal-head">
          <div className="create-head-copy">
            <div className="modal-title" id="createTitle">
              捕捉一条候选事项
            </div>
            <div className="modal-subtitle" id="createSubtitle">
              先记录下来，之后再决定如何处理。
            </div>
          </div>
          <div className="create-head-meta" id="createContextHint">
            Candidate = 尚待整理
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
          <div className="type-picker-wrap" id="createTypePickerWrap">
            <span className="type-picker-label">选择创建类型</span>
            <div
              className="type-picker"
              id="createTypePicker"
              role="group"
              aria-label="创建类型"
            >
              <button
                type="button"
                className="type-option active"
                data-create-type="candidate"
                aria-pressed="true"
              >
                {" "}
                <span className="type-option-top">
                  <span className="type-option-icon">✳</span>
                  <span className="type-option-check">✓</span>
                </span>{" "}
                <span className="type-option-name">候选事项</span>
                <span className="type-option-desc">先捕捉</span>{" "}
              </button>
              <button
                type="button"
                className="type-option"
                data-create-type="task"
                aria-pressed="false"
              >
                {" "}
                <span className="type-option-top">
                  <span className="type-option-icon">✓</span>
                  <span className="type-option-check">✓</span>
                </span>{" "}
                <span className="type-option-name">执行任务</span>
                <span className="type-option-desc">明确行动</span>{" "}
              </button>
              <button
                type="button"
                className="type-option"
                data-create-type="goal"
                aria-pressed="false"
              >
                {" "}
                <span className="type-option-top">
                  <span className="type-option-icon">◎</span>
                  <span className="type-option-check">✓</span>
                </span>{" "}
                <span className="type-option-name">目标</span>
                <span className="type-option-desc">预期结果</span>{" "}
              </button>
              <button
                type="button"
                className="type-option"
                data-create-type="event"
                aria-pressed="false"
              >
                {" "}
                <span className="type-option-top">
                  <span className="type-option-icon">◷</span>
                  <span className="type-option-check">✓</span>
                </span>{" "}
                <span className="type-option-name">日历事件</span>
                <span className="type-option-desc">固定安排</span>{" "}
              </button>
            </div>
          </div>
          <div className="form-divider" id="createFormDivider" />
          <div className="field">
            <label htmlFor="createName" id="createNameLabel">
              事项名称 *
            </label>
            <input
              id="createName"
              required
              maxLength={80}
              placeholder="输入名称，先记录下来…"
            />
          </div>
          <div id="createTagFields" />
          <div id="taskDetailFields" style={{ display: "none" }}>
            <div className="form-row">
              <div className="field">
                <label htmlFor="createCollection">所属 Collection</label>
                <select id="createCollection" defaultValue={"工作 / RINGS"}>
                  <option value="工作 / RINGS">工作 / RINGS</option>
                  <option value="个人成长">个人成长</option>
                  <option value="生活事务">生活事务</option>
                  <option value="学习研究">学习研究</option>
                </select>
              </div>
              <fieldset className="settings-choice-field">
                <legend>优先级</legend>
                <div className="settings-badge-options">
                  <label>
                    <input
                      type="radio"
                      name="createPriority"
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
                      name="createPriority"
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
                      name="createPriority"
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
            <div className="field">
              <span className="choice-label" id="createGoalLabel">
                所属目标（可选）
              </span>
              <div
                className="goal-choices"
                id="createGoalChoices"
                role="group"
                aria-labelledby="createGoalLabel"
              />
              <input type="hidden" id="createGoal" />
            </div>
            <div className="field" id="createStageField" hidden>
              <span className="choice-label" id="createStageLabel">
                所属阶段（可选）
              </span>
              <div
                className="goal-choices"
                id="createStageChoices"
                role="group"
                aria-labelledby="createStageLabel"
              />
              <input type="hidden" id="createStage" />
            </div>
            <div className="segment-section">
              <div className="segment-label">任务形态 Task Kind</div>
              <div
                className="segment-options"
                id="taskKindOptions"
                role="group"
                aria-label="执行事项类型"
              >
                <button
                  type="button"
                  className="segment-option active"
                  data-task-kind="standard"
                  aria-pressed="true"
                >
                  普通任务
                </button>
                <button
                  type="button"
                  className="segment-option"
                  data-task-kind="habit"
                  aria-pressed="false"
                >
                  习惯
                </button>
              </div>
              <div className="field-hint" id="taskKindHint">
                普通任务：一次性或阶段性的执行事项。
              </div>
            </div>
            <section className="task-subtasks-section">
              <div className="candidate-section-head">
                <div>
                  <div className="candidate-section-title">
                    子任务拆分（可选）
                  </div>
                  <div className="candidate-section-help" id="taskSubtasksHint">
                    将一个较大的执行事项拆成可逐步完成的小步骤
                  </div>
                </div>
                <button
                  type="button"
                  className="inline-add-button"
                  id="addTaskSubtask"
                >
                  ＋ 添加子任务
                </button>
              </div>
              <div className="repeat-list" id="taskSubtasks">
                <div className="list-empty-hint">
                  还没有子任务，可以直接创建，也可以稍后拆分。
                </div>
              </div>
            </section>
            <div className="form-row">
              <div className="field">
                <label htmlFor="createEstimate" id="estimateLabel">
                  预计时长（分钟）
                </label>
                <input
                  id="createEstimate"
                  type="number"
                  min="1"
                  step="1"
                  defaultValue="45"
                />
              </div>
              <div className="field">
                <label htmlFor="createDeadline">Deadline（可选）</label>
                <input id="createDeadline" type="date" />
              </div>
            </div>
            <div className="segment-section" id="createScheduleOptions">
              <div className="segment-label">计划安排</div>
              <div
                className="plan-choice-row"
                id="planModeOptions"
                role="group"
                aria-label="计划安排"
              >
                <button
                  type="button"
                  className="plan-choice active"
                  data-plan-mode="backlog"
                  aria-pressed="true"
                >
                  暂不安排
                </button>
                <button
                  type="button"
                  className="plan-choice"
                  data-plan-mode="today"
                  aria-pressed="false"
                >
                  今天
                </button>
                <button
                  type="button"
                  className="plan-choice"
                  data-plan-mode="date"
                  aria-pressed="false"
                >
                  指定日期
                </button>
              </div>
              <div className="field-hint" id="planModeHint">
                先保存到未安排任务池；之后点击「安排到时间」时，再确认具体日期和开始时间。
              </div>
            </div>
            <div
              className="task-extra-grid"
              id="taskScheduleFields"
              style={{ display: "none" }}
            >
              <div className="field" id="planDateField">
                <label htmlFor="createPlanDate">计划日期</label>
                <input id="createPlanDate" type="date" />
              </div>
              <div className="field">
                <label htmlFor="createPlanTime">开始时间（可选）</label>
                <input id="createPlanTime" type="time" defaultValue="14:00" />
              </div>
            </div>
            <section className="task-next-step" id="taskNextStepSection">
              <div className="candidate-section-head">
                <div>
                  <div className="candidate-section-title">
                    下一步 · 后续安排
                  </div>
                  <div className="candidate-section-help">
                    根据当前是否已排期，决定如何衔接下一项
                  </div>
                </div>
              </div>
              <div id="taskNextStepBacklog">
                <div className="next-step-copy">
                  当前任务暂不安排，保存后进入未安排任务池。
                </div>
                <label className="next-step-check">
                  <input type="checkbox" id="nextStepFromPool" />{" "}
                  保存后从任务池选择一项进行排期
                </label>
              </div>
              <div id="taskNextStepScheduled" style={{ display: "none" }}>
                <div className="next-step-copy">
                  当前任务已有时间安排，可以从当前时间块结束处继续安排下一项。
                </div>
                <label className="next-step-check">
                  <input type="checkbox" id="nextStepContinue" />{" "}
                  保存后接续当前时间，选择下一项
                </label>
              </div>
            </section>
          </div>
          <div id="goalDetailFields" style={{ display: "none" }}>
            <div className="form-fixed-choices">
              <fieldset className="settings-choice-field planning-priority-field">
                <legend>目标类型</legend>
                <div className="settings-badge-options">
                  <label>
                    <input
                      type="radio"
                      name="goalType"
                      defaultValue="outcome"
                      defaultChecked
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      成果目标
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="goalType"
                      defaultValue="ongoing"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      持续目标
                    </span>
                  </label>
                </div>
              </fieldset>
              <fieldset className="settings-choice-field planning-priority-field">
                <legend>优先级</legend>
                <div className="settings-badge-options">
                  <label>
                    <input
                      type="radio"
                      name="goalPriority"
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
                      name="goalPriority"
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
                      name="goalPriority"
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
              <fieldset className="settings-choice-field planning-priority-field">
                <legend>目标状态</legend>
                <div className="settings-badge-options">
                  <label>
                    <input
                      type="radio"
                      name="goalStatus"
                      defaultValue="active"
                      defaultChecked
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      进行中
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="goalStatus"
                      defaultValue="draft"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      草稿
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="goalStatus"
                      defaultValue="on_hold"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      暂停
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="goalStatus"
                      defaultValue="completed"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      已完成
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="goalStatus"
                      defaultValue="archived"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      归档
                    </span>
                  </label>
                </div>
              </fieldset>
            </div>
            <p className="field-hint" id="goalTypeHint" />
            <div id="goalTagSlot" />
            <div className="planning-direction-field">
              <div id="goalDirectionLabel" className="choice-label">
                所属方向
              </div>
              <input type="hidden" id="goalDirectionInput" />
              <div
                id="goalDirectionChoices"
                role="group"
                aria-labelledby="goalDirectionLabel"
              />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="goalStartInput">开始日期</label>
                <input id="goalStartInput" type="date" />
              </div>
              <div className="field">
                <label htmlFor="goalDueInput" id="goalDueLabel">
                  目标日期
                </label>
                <input
                  id="goalDueInput"
                  type="date"
                  aria-describedby="goalDatesHint"
                />
              </div>
            </div>
            <p className="field-hint" id="goalDatesHint" hidden>
              持续目标可只填开始日期，阶段和任务可分别安排时间。
            </p>
            <div className="goal-context-row">
              <div id="goalContextSlot" />
              <div className="field" id="goalCriteriaField">
                <label htmlFor="goalCriteriaInput">完成条件（可选）</label>
                <textarea
                  id="goalCriteriaInput"
                  rows={3}
                  placeholder="写下交付物或验收标准"
                />
              </div>
              <section className="goal-stages-section">
                <div className="candidate-section-head">
                  <div>
                    <div className="candidate-section-title">
                      子阶段（可选）
                    </div>
                    <div className="candidate-section-help">
                      把目标拆成几个阶段，后续可以逐步推进
                    </div>
                  </div>
                  <button
                    type="button"
                    className="inline-add-button"
                    id="addGoalStage"
                  >
                    ＋ 添加阶段
                  </button>
                </div>
                <div className="repeat-list" id="goalStages">
                  <div className="list-empty-hint">
                    暂未拆分阶段，可以创建目标后再补充。
                  </div>
                </div>
              </section>
            </div>
          </div>
          <div
            className="event-time-fields"
            id="eventFields"
            style={{ display: "none" }}
          >
            <div className="field">
              <label htmlFor="eventDate">事件日期</label>
              <input id="eventDate" type="date" defaultValue="2026-11-17" />
            </div>
            <div className="field">
              <label htmlFor="eventTime">开始时间 *</label>
              <input id="eventTime" type="time" defaultValue="14:00" required />
            </div>
            <div className="field">
              <label htmlFor="eventEndTime">结束时间（可稍后补充）</label>
              <input id="eventEndTime" type="time" />
            </div>
          </div>
          <div
            className="field-hint event-end-hint"
            id="eventEndHint"
            style={{ display: "none" }}
          >
            可以先记录开始时间；活动结束后，再点击日历事件补充实际结束时间。
          </div>
          <div id="candidateDetailFields" style={{ display: "none" }}>
            <section
              className="candidate-section"
              id="candidateCaptureCategorySection"
            >
              <div className="candidate-section-head">
                <div>
                  <div className="candidate-section-title">分类（选一项）</div>
                </div>
              </div>
              <div
                className="candidate-category-grid"
                id="candidateCategoryOptions"
                role="group"
                aria-label="选择分类"
              />
            </section>
            <div id="candidateTagOptions" />
            <section className="candidate-section">
              <div className="field">
                <label htmlFor="candidateContextNote">备注</label>
                <textarea
                  id="candidateContextNote"
                  rows={4}
                  placeholder="补充背景、想法或临时备注…"
                />
              </div>
              <div className="field">
                <label htmlFor="candidateCaptureSource">
                  来源 / 触发点（可选）
                </label>
                <input
                  id="candidateCaptureSource"
                  placeholder="例如：网页、会议、聊天或项目评审…"
                />
              </div>
            </section>
          </div>
          <div id="candidateChecklist" />
          <div id="genericContextFields" style={{ display: "none" }}>
            <section className="candidate-section" id="createNoteSection">
              <div className="candidate-section-head">
                <div>
                  <div className="candidate-section-title">上下文 · 备注</div>
                  <div className="candidate-section-help">
                    记录背景、补充说明、执行过程中的信息或需要注意的事项
                  </div>
                </div>
              </div>
              <textarea
                className="candidate-context-textarea"
                id="createNote"
                aria-label="上下文备注"
                placeholder="补充背景、目标说明、事件信息或临时备注……"
              />
            </section>
            <div id="createSharedContext" />
          </div>
        </div>
        <div className="modal-actions">
          <div className="modal-footer-note" id="createFooterNote">
            候选事项可以先保存，稍后再决定是否转为执行任务。
          </div>
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button
            type="submit"
            className="primary-button"
            id="createSubmitButton"
          >
            创建 Candidate
          </button>
          <button
            type="submit"
            className="secondary-button"
            id="createStartTaskNow"
            hidden
          >
            保存并立即开始
          </button>
        </div>
      </form>
    </div>
  );
}
