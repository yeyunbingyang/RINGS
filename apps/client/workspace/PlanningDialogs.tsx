export function PlanningDirectionBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="planningDirectionBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="planningDirectionTitle"
    >
      <form className="modal candidate-detail-modal" id="planningDirectionForm">
        <div className="modal-head">
          <div className="modal-title" id="planningDirectionTitle">
            新建发展方向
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
            <label htmlFor="planningDirectionName">方向名称</label>
            <input id="planningDirectionName" required maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="planningDirectionDescription">方向说明</label>
            <textarea id="planningDirectionDescription" rows={4} />
          </div>
          <fieldset className="settings-choice-field">
            <legend>状态</legend>
            <div className="settings-badge-options">
              <label>
                <input
                  type="radio"
                  name="planningDirectionStatus"
                  defaultValue="active"
                  defaultChecked
                />
                <span>
                  <i className="badge-choice-mark" aria-hidden="true">
                    ✓
                  </i>
                  活跃
                </span>
              </label>
              <label>
                <input
                  type="radio"
                  name="planningDirectionStatus"
                  defaultValue="paused"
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
                  name="planningDirectionStatus"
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
        <div className="modal-actions">
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button type="submit" className="primary-button">
            保存方向
          </button>
        </div>
      </form>
    </div>
  );
}

export function DirectionGoalBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="directionGoalBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="directionGoalTitle"
    >
      <form className="modal candidate-detail-modal" id="directionGoalForm">
        <div className="modal-head">
          <div>
            <div className="modal-title" id="directionGoalTitle">
              关联已有目标
            </div>
            <div className="modal-subtitle" id="directionGoalDestination" />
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
          <input type="hidden" id="directionGoalId" />
          <div
            id="directionGoalChoices"
            role="group"
            aria-label="选择要关联的目标"
          />
          <p className="field-hint" id="directionGoalHint" role="status" />
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button
            type="submit"
            className="primary-button"
            id="confirmDirectionGoal"
            disabled
          >
            关联目标
          </button>
        </div>
      </form>
    </div>
  );
}

export function StageEditBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="stageEditBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stageEditTitle"
    >
      <form className="modal candidate-detail-modal" id="stageEditForm">
        <div className="modal-head">
          <div>
            <div className="modal-title" id="stageEditTitle">
              编辑阶段
            </div>
            <div className="modal-subtitle" id="stageEditGoal" />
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
          <div className="field">
            <label htmlFor="stageName">阶段名称 *</label>
            <input id="stageName" maxLength={120} required />
          </div>
          <div
            className="module-tabs candidate-edit-tabs"
            role="tablist"
            aria-label="阶段编辑分组"
          >
            <button
              type="button"
              className="module-tab"
              role="tab"
              id="stage-tab-basics"
              aria-controls="stage-panel-basics"
              aria-selected="true"
              tabIndex={0}
            >
              基础信息
            </button>
            <button
              type="button"
              className="module-tab"
              role="tab"
              id="stage-tab-resources"
              aria-controls="stage-panel-resources"
              aria-selected="false"
              tabIndex={-1}
            >
              清单
            </button>
          </div>
        </div>
        <div className="modal-scroll">
          <div
            id="stage-panel-basics"
            role="tabpanel"
            aria-labelledby="stage-tab-basics"
          >
            <div className="form-fixed-choices">
              <fieldset className="settings-choice-field">
                <legend>阶段状态</legend>
                <div className="settings-badge-options">
                  <label>
                    <input
                      type="radio"
                      name="stageStatus"
                      defaultValue="not_started"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      未开始
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="stageStatus"
                      defaultValue="in_progress"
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
                      name="stageStatus"
                      defaultValue="blocked"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      受阻
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="stageStatus"
                      defaultValue="completed"
                    />
                    <span>
                      <i className="badge-choice-mark" aria-hidden="true">
                        ✓
                      </i>
                      已完成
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
                      name="stagePriority"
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
                      name="stagePriority"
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
                      name="stagePriority"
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
            <section id="stageTagFields" />
            <div className="form-row">
              <div className="field">
                <label htmlFor="stageStart">开始日期</label>
                <input type="date" id="stageStart" />
              </div>
              <div className="field">
                <label htmlFor="stageDue">计划完成日期</label>
                <input type="date" id="stageDue" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="stageDescription">阶段说明 / 备注</label>
              <textarea id="stageDescription" rows={5} />
            </div>
            <div className="field">
              <label htmlFor="stageCriteria">完成条件</label>
              <textarea id="stageCriteria" rows={4} />
            </div>
          </div>
          <div
            id="stage-panel-resources"
            role="tabpanel"
            aria-labelledby="stage-tab-resources"
            hidden
          >
            <div id="stageSharedContext" />
          </div>
        </div>
        <div className="modal-actions candidate-edit-footer">
          <div role="status" id="stageEditError" />
          <div className="candidate-edit-actions">
            <button type="button" className="secondary-button" data-close="">
              取消
            </button>
            <button type="submit" className="primary-button">
              保存阶段
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function StageLinkBackdrop() {
  return (
    <div
      className="modal-backdrop"
      id="stageLinkBackdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stageLinkTitle"
    >
      <form className="modal candidate-detail-modal" id="stageLinkForm">
        <div className="modal-head">
          <div className="modal-title" id="stageLinkTitle">
            关联已有任务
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
          <div id="stageLinkChoices" role="group" aria-label="可关联任务" />
          <input id="stageLinkTask" type="hidden" />
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-button" data-close="">
            取消
          </button>
          <button
            type="submit"
            className="primary-button"
            id="confirmStageLink"
            disabled
          >
            关联任务
          </button>
        </div>
      </form>
    </div>
  );
}
