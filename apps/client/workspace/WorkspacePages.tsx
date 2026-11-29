import { CandidateList } from "./CandidateList";
import type { CandidateListState } from "./workspace-state";

export function Candidates({
  active,
  list,
}: {
  active: boolean;
  list: CandidateListState | null;
}) {
  return (
    <section
      id="candidatePage"
      aria-label="候选事项"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading">
        <div>
          <div className="eyebrow">{"INBOX & CONSIDERATION"}</div>
          <h1>候选事项</h1>
          <p>先捕捉，不急于安排；先收集，再决定是否转化为正式事项。</p>
        </div>
        <button className="primary-button" id="addCandidatePage">
          ＋ 快速捕捉
        </button>
      </div>
      <div className="module-toolbar">
        <div className="candidate-category-filter">
          <div
            className="module-tabs"
            id="candidateTabs"
            style={{ flexWrap: "wrap" }}
            role="group"
            aria-label="按分类筛选"
            aria-describedby="candidateCaptureHint"
          />
          <p className="candidate-capture-hint" id="candidateCaptureHint">
            双击分类可快速捕捉
          </p>
        </div>
        <input
          className="module-search"
          id="candidateSearch"
          placeholder="搜索名称、说明或标签…"
          aria-label="搜索候选事项"
        />
        <select
          className="module-select"
          id="candidateTagFilter"
          aria-label="按标签筛选"
        >
          <option value="">全部标签</option>
        </select>
        <select
          className="module-select"
          id="candidateStatus"
          hidden
          defaultValue={"待整理"}
        >
          <option value="all">全部状态</option>
          <option value="待整理">待整理</option>
          <option value="已保留">已保留</option>
          <option value="已转化">已转化</option>
          <option value="已归档">已归档</option>
        </select>
        <select
          className="module-select"
          id="candidateSort"
          aria-label="候选事项排序"
        >
          <option value="newest">最近添加</option>
          <option value="oldest">最早添加</option>
          <option value="title">标题排序</option>
        </select>
      </div>
      <div className="candidate-workspace">
        <div className="candidate-list-column">
          <div className="candidate-status-strip" id="candidateStatusStrip">
            <button
              type="button"
              className="status-chip"
              data-candidate-status="all"
              aria-pressed="false"
            >
              全部状态 <b id="candidateCountAll">0</b>
            </button>
            <button
              type="button"
              className="status-chip active"
              data-candidate-status="待整理"
              aria-pressed="true"
            >
              待整理 <b id="candidateCountPending">0</b>
            </button>
            <button className="status-chip" data-candidate-status="已保留">
              已保留 <b id="candidateCountKept">0</b>
            </button>
            <button className="status-chip" data-candidate-status="已转化">
              已转化 <b id="candidateCountConverted">0</b>
            </button>
            <button className="status-chip" data-candidate-status="已归档">
              已归档 <b id="candidateCountArchived">0</b>
            </button>
          </div>
          <div className="candidate-list-tools">
            <label className="candidate-select-all">
              <input type="checkbox" id="selectAllCandidates" /> 全选
            </label>
            <button className="text-action" id="bulkArchiveCandidates">
              批量归档
            </button>
            <span id="candidatePageCount" />
          </div>
          <CandidateList list={list} />
        </div>
        <aside className="candidate-detail-pane" id="candidateDetailPane">
          <div className="detail-empty">
            <span className="detail-empty-icon">◎</span>
            <strong>选择一条候选事项</strong>
            <p>在左侧选择内容，查看详情并决定下一步。</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

export function Settings({ active }: { active: boolean }) {
  return (
    <section
      id="settingsPage"
      aria-label="工作台设置"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading">
        <div>
          <div className="eyebrow">WORKSPACE PREFERENCES</div>
          <h1>工作台设置</h1>
          <p>管理工作区偏好、导航快捷操作和本机数据。</p>
        </div>
      </div>
      <div
        className="module-tabs settings-page-tabs"
        role="tablist"
        aria-label="设置分组"
      >
        <button
          type="button"
          className="module-tab active"
          role="tab"
          id="settings-tab-preferences"
          aria-controls="settings-panel-preferences"
          aria-selected="true"
          tabIndex={0}
          data-settings-panel="preferences"
        >
          工作区与偏好
        </button>
        <button
          type="button"
          className="module-tab"
          role="tab"
          id="settings-tab-navigation"
          aria-controls="settings-panel-navigation"
          aria-selected="false"
          tabIndex={-1}
          data-settings-panel="navigation"
        >
          导航与快捷操作
        </button>
        <button
          type="button"
          className="module-tab"
          role="tab"
          id="settings-tab-tags"
          aria-controls="settings-panel-tags"
          aria-selected="false"
          tabIndex={-1}
          data-settings-panel="tags"
        >
          标签管理
        </button>
        <button
          type="button"
          className="module-tab"
          role="tab"
          id="settings-tab-data"
          aria-controls="settings-panel-data"
          aria-selected="false"
          tabIndex={-1}
          data-settings-panel="data"
        >
          数据与恢复
        </button>
      </div>
      <section
        className="settings-panel"
        id="settings-panel-preferences"
        role="tabpanel"
        aria-labelledby="settings-tab-preferences"
      >
        <div className="settings-preferences-grid">
          <section className="settings-preference-card">
            <div className="settings-preference-head">
              <div>
                <strong>调度偏好</strong>
                <span>影响新建事项与时间视图的默认行为</span>
              </div>
              <span className="settings-preference-icon">◷</span>
            </div>
            <fieldset className="settings-choice-field">
              <legend>每周起始日</legend>
              <div className="settings-badge-options">
                <label>
                  <input
                    type="radio"
                    name="weekStartSetting"
                    defaultValue="1"
                    defaultChecked
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    周一
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="weekStartSetting"
                    defaultValue="0"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    周日
                  </span>
                </label>
              </div>
            </fieldset>
            <fieldset className="settings-choice-field">
              <legend>新任务默认预计耗时</legend>
              <div className="settings-badge-options">
                <label>
                  <input
                    type="radio"
                    name="defaultEstimateSetting"
                    defaultValue="25"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    25 分钟
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="defaultEstimateSetting"
                    defaultValue="45"
                    defaultChecked
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    45 分钟
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="defaultEstimateSetting"
                    defaultValue="60"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    60 分钟
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="defaultEstimateSetting"
                    defaultValue="90"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    90 分钟
                  </span>
                </label>
              </div>
            </fieldset>
          </section>
          <section className="settings-preference-card">
            <div className="settings-preference-head">
              <div>
                <strong>界面显示</strong>
                <span>控制工作台的视觉密度</span>
              </div>
              <span className="settings-preference-icon">▦</span>
            </div>
            <fieldset className="settings-choice-field">
              <legend>列表密度</legend>
              <div className="settings-badge-options">
                <label>
                  <input
                    type="radio"
                    name="densitySetting"
                    defaultValue="comfortable"
                    defaultChecked
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    舒适
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="densitySetting"
                    defaultValue="compact"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    紧凑
                  </span>
                </label>
              </div>
            </fieldset>
            <div className="settings-toggle-row">
              <div>
                <strong id="navCountsLabel">显示任务统计角标</strong>
                <small id="navCountsHint">在左侧导航显示待处理数量</small>
              </div>
              <div
                className="settings-badge-options"
                role="radiogroup"
                aria-labelledby="navCountsLabel"
                aria-describedby="navCountsHint"
              >
                <label>
                  <input
                    type="radio"
                    name="showNavCounts"
                    defaultValue="true"
                    id="showNavCountsSetting"
                    defaultChecked
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    显示
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="showNavCounts"
                    defaultValue="false"
                    id="hideNavCountsSetting"
                  />
                  <span>
                    <i className="badge-choice-mark" aria-hidden="true">
                      ✓
                    </i>
                    隐藏
                  </span>
                </label>
              </div>
            </div>
          </section>
        </div>
        <div className="settings-footer">
          <button className="primary-button" id="saveAppPreferences">
            保存工作区偏好
          </button>
        </div>
      </section>
      <section
        className="settings-panel"
        id="settings-panel-navigation"
        role="tabpanel"
        aria-labelledby="settings-tab-navigation"
        hidden
      >
        <div className="settings-card">
          <div className="module-tabs">
            <button className="module-tab active" data-settings-tab="sidebar">
              左侧导航
            </button>
            <button className="module-tab" data-settings-tab="top">
              顶部快捷按钮
            </button>
          </div>
          <div id="settingsConfigArea" />
          <div className="settings-footer">
            <button className="secondary-button" id="resetNavSettings">
              恢复默认导航
            </button>
            <button className="primary-button" id="saveNavSettings">
              保存导航与快捷操作
            </button>
          </div>
        </div>
      </section>
      <section
        className="settings-panel"
        id="settings-panel-tags"
        role="tabpanel"
        aria-labelledby="settings-tab-tags"
        hidden
      >
        <div id="tagLibraryHome" />
      </section>
      <section
        className="settings-panel"
        id="settings-panel-data"
        role="tabpanel"
        aria-labelledby="settings-tab-data"
        hidden
      >
        <section className="settings-preference-card">
          <div className="settings-preference-head">
            <div>
              <strong>备份与恢复</strong>
              <span>导出、导入与恢复工作台数据</span>
            </div>
            <span className="settings-preference-icon">▤</span>
          </div>
          <p className="settings-data-note">
            备份包含工作台、甘特图、回收站、复盘、改进事项、业务日志和偏好。导入前会提示替换，并在本机数据库保留导入前的副本。
          </p>
          <div className="settings-data-actions">
            <button className="secondary-button" id="exportDemoData">
              导出演示数据 JSON
            </button>
            <button className="secondary-button" id="importWorkspaceBackup">
              导入恢复
            </button>
            <input
              id="workspaceBackupFile"
              type="file"
              accept=".json,application/json"
              hidden
            />
            <button className="secondary-button" id="downloadPreImport">
              下载导入前副本
            </button>
            <button className="secondary-button" id="openWorkspaceTrash">
              回收站
            </button>
            <button className="text-action" id="resetDemoData">
              清除本地数据
            </button>
          </div>
        </section>
      </section>
    </section>
  );
}

export function PinnedItems({ active }: { active: boolean }) {
  return (
    <section
      id="pinnedPage"
      aria-labelledby="pinnedStageHeading"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading">
        <div>
          <h1 id="pinnedStageHeading" tabIndex={-1}>
            挂起事项
          </h1>
          <p>按需展开一个阶段或任务，查看接下来要推进的事项。</p>
        </div>
      </div>
      <div className="pinned-stage-box" id="pinnedStageList" />
    </section>
  );
}

export function Trash({ active }: { active: boolean }) {
  return (
    <section
      id="trashPage"
      aria-labelledby="trashHeading"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading">
        <div>
          <h1 id="trashHeading" tabIndex={-1}>
            回收站
          </h1>
          <p>恢复误删的记录，或永久删除不再需要的内容。</p>
        </div>
      </div>
      <div className="module-toolbar trash-toolbar">
        <div
          className="choice-group"
          id="trashTypes"
          role="group"
          aria-label="按记录类型筛选"
        />
        <label className="searchbox">
          {" "}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </svg>{" "}
          <input
            id="trashSearch"
            aria-label="搜索回收站记录"
            placeholder="搜索记录名称…"
          />{" "}
        </label>
      </div>
      <div className="planning-list-heading">
        <strong>已删除记录</strong>
        <span id="trashCount" role="status" />
      </div>
      <div id="trashRows" />
    </section>
  );
}

export function Planning({ active }: { active: boolean }) {
  return (
    <section
      id="planningPage"
      aria-labelledby="planningHeading"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading overview-heading">
        <div>
          <h1 id="planningHeading">执行规划</h1>
          <p id="planningDescription">按目标和阶段拆解、安排并推进任务。</p>
        </div>
        <div className="planning-overview" id="planningOverview" />
        <div className="overview-heading-action planning-heading-actions">
          <div
            className="planning-view-switch"
            id="planningViewSwitch"
            role="group"
            aria-label="执行规划视图"
          >
            <button
              type="button"
              className="choice-button"
              data-planning-view="list"
              aria-pressed="true"
              aria-controls="planningListView"
            >
              目标拆解
            </button>
            <button
              type="button"
              className="choice-button"
              data-planning-view="library"
              aria-pressed="false"
              aria-controls="executionPage"
            >
              未归属与习惯
            </button>
          </div>
          <button className="primary-button" id="createPlanningGoal">
            ＋ 新建目标
          </button>
          <button className="primary-button" id="addExecutionItem" hidden>
            ＋ 新建任务
          </button>
          <button className="secondary-button" id="addLibraryHabit" hidden>
            ＋ 新建习惯
          </button>
        </div>
      </div>
      <div
        className="planning-direction-pane"
        id="planningDirections"
        role="group"
        aria-labelledby="planningDirectionHeading"
      >
        <strong
          className="planning-direction-label"
          id="planningDirectionHeading"
        >
          发展方向
        </strong>
        <input type="hidden" id="planningDirectionValue" />
        <div
          id="planningDirectionList"
          role="group"
          aria-label="按发展方向筛选"
        />
        <div className="planning-direction-head">
          <button
            className="secondary-button"
            id="createPlanningDirection"
            type="button"
          >
            ＋ 方向
          </button>
        </div>
        <div
          className="planning-direction-actions"
          id="planningDirectionActions"
          role="group"
          aria-label="管理当前方向"
          hidden
        >
          <button
            type="button"
            className="secondary-button"
            id="editPlanningDirection"
          >
            编辑方向
          </button>
          <button
            type="button"
            className="secondary-button"
            id="createDirectionGoal"
          >
            ＋ 新建目标
          </button>
          <button
            type="button"
            className="secondary-button"
            id="linkDirectionGoal"
          >
            关联已有目标
          </button>
        </div>
      </div>
      <div className="module-toolbar work-filter-row" id="planningTaskFilters">
        <label>
          任务状态{" "}
          <select className="module-select" id="planningTaskStatus">
            <option value="active">未完成</option>
            <option value="completed">已完成</option>
            <option value="any">全部</option>
          </select>
        </label>
        <label>
          任务顺序{" "}
          <select className="module-select" id="planningTaskSort">
            <option value="priority">优先级与开始时间</option>
            <option value="manual">手动顺序</option>
          </select>
        </label>
      </div>
      <div className="planning-workspace" id="planningListView">
        <div className="planning-list-column">
          <div className="planning-list-heading">
            <strong>目标列表</strong>
            <span id="planningCount">0 个目标</span>
            <span
              className="planning-upcoming-empty"
              id="planningUpcomingEmpty"
              hidden
            >
              未来 7 天暂无安排
            </span>
          </div>
          <div className="planning-toolbar">
            <label className="module-search searchbox">
              {" "}
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>{" "}
              <input
                id="planningSearch"
                placeholder="搜索目标或阶段…"
                aria-label="搜索目标或阶段"
              />{" "}
            </label>
            <details className="planning-filter-panel">
              <summary>筛选与排序</summary>
              <div className="work-filter-row">
                <div
                  className="work-filter-group"
                  role="group"
                  aria-label="目标状态"
                >
                  <span className="work-filter-label" aria-hidden="true">
                    状态
                  </span>
                  <div id="planningTabs">
                    <button
                      type="button"
                      className="module-tab"
                      data-planning-filter="all"
                      aria-pressed="false"
                    >
                      全部
                    </button>
                    <button
                      type="button"
                      className="module-tab"
                      data-planning-filter="active"
                      data-work-state="in_progress"
                      aria-pressed="true"
                    >
                      <span aria-hidden="true" />
                      进行中
                    </button>
                    <button
                      type="button"
                      className="module-tab"
                      data-planning-filter="draft"
                      data-work-state="draft"
                      aria-pressed="false"
                    >
                      <span aria-hidden="true" />
                      草稿
                    </button>
                    <button
                      type="button"
                      className="module-tab"
                      data-planning-filter="on_hold"
                      data-work-state="on_hold"
                      aria-pressed="false"
                    >
                      <span aria-hidden="true" />
                      暂停
                    </button>
                    <button
                      type="button"
                      className="module-tab"
                      data-planning-filter="completed"
                      data-work-state="completed"
                      aria-pressed="false"
                    >
                      <span aria-hidden="true" />
                      已完成
                    </button>
                    <button
                      type="button"
                      className="module-tab"
                      data-planning-filter="archived"
                      data-work-state="archived"
                      aria-pressed="false"
                    >
                      <span aria-hidden="true" />
                      已归档
                    </button>
                  </div>
                </div>
                <div
                  className="choice-group work-filter-group"
                  data-filter-kind="type"
                  id="planningTypeFilter"
                  role="group"
                  aria-label="目标类型"
                >
                  <span className="work-filter-label" aria-hidden="true">
                    类型
                  </span>
                  <button
                    type="button"
                    className="choice-button"
                    data-goal-type="all"
                    aria-pressed="true"
                  >
                    全部
                  </button>
                  <button
                    type="button"
                    className="choice-button"
                    data-goal-type="ongoing"
                    aria-pressed="false"
                  >
                    <span aria-hidden="true">↻</span>持续目标
                  </button>
                  <button
                    type="button"
                    className="choice-button"
                    data-goal-type="outcome"
                    aria-pressed="false"
                  >
                    <span aria-hidden="true">◎</span>成果目标
                  </button>
                </div>
              </div>
              <div className="work-filter-row">
                <div
                  className="choice-group work-filter-group"
                  data-filter-kind="sort"
                  id="planningSort"
                  role="group"
                  aria-label="目标排序"
                >
                  <span className="work-filter-label" aria-hidden="true">
                    ↕ 排序
                  </span>
                  <button
                    className="choice-button"
                    type="button"
                    data-sort="manual"
                    aria-pressed="false"
                    title="手动顺序"
                    aria-label="手动顺序"
                  >
                    手动
                  </button>
                  <button
                    className="choice-button"
                    type="button"
                    data-sort="priority"
                    aria-pressed="true"
                  >
                    优先级与开始时间
                  </button>
                  <button
                    className="choice-button"
                    type="button"
                    data-sort="updated"
                    aria-pressed="false"
                  >
                    最近创建
                  </button>
                  <button
                    className="choice-button"
                    type="button"
                    data-sort="progress"
                    aria-pressed="false"
                    title="完成进度"
                    aria-label="完成进度"
                  >
                    进度
                  </button>
                  <button
                    className="choice-button"
                    type="button"
                    data-sort="deadline"
                    aria-pressed="false"
                    title="目标日期"
                    aria-label="目标日期"
                  >
                    日期
                  </button>
                </div>
              </div>
            </details>
          </div>
          <div id="planningGoalList" className="planning-goal-list" />
          <section id="planningUpcomingSection" aria-label="近期安排" hidden>
            <div className="planning-list-heading upcoming-heading">
              <strong>近期安排</strong>
              <span>未来 7 天</span>
            </div>
            <div id="planningUpcoming" className="planning-upcoming" />
          </section>
        </div>
        <aside
          className="planning-detail-pane"
          id="planningDetailPane"
          tabIndex={0}
          aria-label="目标或阶段详情"
        >
          <div className="detail-empty">
            <span className="detail-empty-icon">◎</span>
            <strong>选择一个目标</strong>
            <p>查看目标说明、阶段进度与关联任务。</p>
          </div>
        </aside>
      </div>
      <div id="planningGanttView" hidden>
        <iframe id="ringsGanttFrame" title="规划甘特图" />
      </div>
      <section id="executionPage" aria-label="未归属任务与习惯" hidden>
        <button
          type="button"
          className="secondary-button execution-detail-back"
          id="executionDetailBack"
          hidden
        >
          返回
        </button>
        <div className="execution-library-overview">
          <div className="execution-overview" id="executionOverview" />
        </div>
        <div className="module-toolbar work-filter-row">
          <div
            className="module-tabs work-filter-group"
            id="executionTabs"
            data-filter-kind="type"
            role="group"
            aria-label="执行事项类型"
          >
            <span className="work-filter-label" aria-hidden="true">
              类型
            </span>
            <button className="module-tab active" data-exec-filter="all">
              全部
            </button>
            <button className="module-tab" data-exec-filter="task">
              未归属任务
            </button>
            <button className="module-tab" data-exec-filter="habit">
              习惯
            </button>
          </div>
          <label className="work-filter-group">
            <span className="work-filter-label">状态</span>{" "}
            <select
              className="module-select"
              id="executionStatus"
              defaultValue={"active"}
            >
              <option value="active">未完成</option>
              <option value="any">全部</option>
              <option value="all">未归档</option>
              <option value="not_started">未开始</option>
              <option value="in_progress">进行中</option>
              <option value="interrupted">已中断</option>
              <option value="blocked">已阻塞</option>
              <option value="unscheduled">未安排</option>
              <option value="overdue">计划超时</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
              <option value="abandoned">已废弃</option>
              <option value="archived">已归档</option>
            </select>
          </label>
          <div className="work-filter-row" id="taskManagementFilters" hidden>
            <label>
              归属{" "}
              <select className="module-select" id="taskManagementPlacement" />
            </label>
            <label>
              标签 <select className="module-select" id="taskManagementTag" />
            </label>
          </div>
          <input
            className="module-search"
            id="executionSearch"
            placeholder="搜索执行事项…"
            aria-label="搜索执行事项"
          />
        </div>
        <div className="execution-workspace">
          <div className="execution-list-column">
            <div className="execution-list-head">
              <div>
                <strong id="executionListTitle">全部执行事项</strong>
                <span id="executionListHint">任务与习惯分区展示，分别管理</span>
              </div>
              <select
                className="module-select"
                id="executionSort"
                aria-label="任务排序"
              >
                <option value="priority">优先级与开始时间</option>
                <option value="manual">手动顺序</option>
                <option value="deadline">截止日期</option>
                <option value="title">名称</option>
              </select>
            </div>
            <div className="module-list execution-list" id="executionList" />
          </div>
          <aside
            className="execution-detail-pane"
            id="executionDetailPane"
            tabIndex={-1}
          >
            <div className="detail-empty">
              <span className="detail-empty-icon">✓</span>
              <strong>选择一项执行事项</strong>
              <p>查看任务属性、子任务或习惯记录。</p>
            </div>
          </aside>
        </div>
      </section>
    </section>
  );
}

export function DevelopmentMap({ active }: { active: boolean }) {
  return (
    <section
      id="developmentPage"
      aria-labelledby="developmentHeading"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading">
        <div>
          <h1 id="developmentHeading">开发地图</h1>
          <p>回顾每次开发改动的前后差异与验收记录。</p>
        </div>
      </div>
      <div className="development-map-layout">
        <section
          className="panel development-map-list"
          aria-labelledby="developmentListHeading"
        >
          <h2 id="developmentListHeading">变更清单</h2>
          <div
            className="choice-group development-map-toolbar"
            role="group"
            aria-label="变更类型"
          >
            <button
              type="button"
              className="choice-button"
              data-development-filter="all"
              aria-pressed="true"
            >
              全部
            </button>
            <button
              type="button"
              className="choice-button"
              data-development-filter="new"
              aria-pressed="false"
            >
              新增
            </button>
            <button
              type="button"
              className="choice-button"
              data-development-filter="changed"
              aria-pressed="false"
            >
              修改
            </button>
          </div>
          <div className="development-map-list-items" id="developmentEntries" />
        </section>
        <section
          className="panel development-map-detail"
          id="developmentDetail"
          aria-label="变更详情"
          aria-live="polite"
        />
      </div>
    </section>
  );
}

export function Review({ active }: { active: boolean }) {
  return (
    <section
      id="reviewPage"
      aria-label="复盘中心"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading review-v17-heading">
        <div>
          <div className="eyebrow">REFLECTION CENTER</div>
          <h1>复盘中心</h1>
          <p>先回顾事实，再分析原因，最后把结论转化为下一阶段行动。</p>
        </div>
        <div className="review-v17-period-tools">
          <label htmlFor="reviewV17Period">复盘周期</label>
          <select
            id="reviewV17Period"
            className="module-select"
            defaultValue={"week"}
          >
            <option value="week">每周复盘</option>
            <option value="day">每日复盘</option>
            <option value="month">每月复盘</option>
            <option value="custom">自定义周期</option>
          </select>
          <label className="review-v17-custom-date">
            开始 <input type="date" id="reviewV17CustomStart" />
          </label>
          <label className="review-v17-custom-date">
            结束 <input type="date" id="reviewV17CustomEnd" />
          </label>
          <button className="secondary-button" id="reviewV17Prev">
            ← 上一周期
          </button>
          <button className="secondary-button" id="reviewV17Next">
            下一周期 →
          </button>
        </div>
      </div>
      <section
        className="review-v17-card review-scheduled-card"
        aria-labelledby="reviewScheduleHeading"
      >
        <div className="review-v17-card-head">
          <strong id="reviewScheduleHeading">定时复盘</strong>
        </div>
        <details id="reviewScheduleSettings">
          <summary>设置日、周、月复盘时间</summary>
          <form id="reviewScheduleForm">
            <div id="reviewScheduleFields" />
            <p>
              到点生成 15
              分钟排期。工作台关闭时，重新打开会补上当前周期已到点的任务。
            </p>
            <button type="submit" className="secondary-button">
              保存复盘时间
            </button>
          </form>
        </details>
        <div id="reviewScheduledTasks" />
      </section>
      <div className="review-v17-tabs" role="tablist" aria-label="复盘中心功能">
        <button
          type="button"
          className="review-v17-tab active"
          data-review-tab="cycle"
          id="reviewCycleTab"
          role="tab"
          aria-selected="true"
          aria-controls="reviewV17Cycle"
        >
          周期复盘
        </button>
        <button
          type="button"
          className="review-v17-tab"
          data-review-tab="history"
          id="reviewHistoryTab"
          role="tab"
          aria-selected="false"
          aria-controls="reviewV17History"
          tabIndex={-1}
        >
          历史复盘
        </button>
        <button
          type="button"
          className="review-v17-tab"
          data-review-tab="improvements"
          id="reviewImprovementsTab"
          role="tab"
          aria-selected="false"
          aria-controls="reviewV17Improvements"
          tabIndex={-1}
        >
          改进追踪
        </button>
      </div>
      <section
        className="review-v17-view active"
        id="reviewV17Cycle"
        role="tabpanel"
        aria-labelledby="reviewCycleTab"
      >
        <div className="review-v17-period-card" id="reviewV17PeriodSummary" />
        <div className="review-v17-progress" id="reviewV17Progress" />
        <div className="review-v17-section-head">
          <div>
            <h2>周期事实</h2>
            <p>统计只呈现可确认的数据；没有记录不等于没有执行。</p>
          </div>
          <span className="review-v17-source-note">
            任务 · 习惯 · 目标 · 时间安排
          </span>
        </div>
        <div className="review-v17-kpis" id="reviewV17Kpis" />
        <div className="review-v17-two-col">
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>任务与计划结果</strong>
                <small>任务完成与计划执行分别统计</small>
              </div>
            </div>
            <div id="reviewV17TaskFacts" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>时间投入</strong>
                <small>计划时长与实际 Session 分开计算</small>
              </div>
            </div>
            <div id="reviewV17TimeFacts" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>习惯记录</strong>
                <small>区分已记录、未记录与明确未执行</small>
              </div>
            </div>
            <div id="reviewV17HabitFacts" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>目标变化</strong>
                <small>优先显示周期内可追溯的阶段变化</small>
              </div>
            </div>
            <div id="reviewV17GoalFacts" />
          </section>
        </div>
        <div className="review-v17-section-head">
          <div>
            <h2>复盘记录</h2>
            <p>以下内容由用户填写，统计数据不会自动替你判断原因。</p>
          </div>
          <span className="review-v17-draft" id="reviewV17DraftState">
            未保存
          </span>
        </div>
        <div className="review-v17-form-grid">
          <section className="review-v17-card review-v17-form-card">
            <label htmlFor="reviewV17Achievements">
              01 · 本周期取得了哪些成果？
            </label>
            <textarea
              id="reviewV17Achievements"
              placeholder="记录完成的任务、目标进展、习惯坚持，以及值得保留的成果…"
            />
          </section>
          <section className="review-v17-card review-v17-form-card">
            <label htmlFor="reviewV17Deviations">
              02 · 哪些事情没有按计划进行？
            </label>
            <textarea
              id="reviewV17Deviations"
              placeholder="记录超时、未完成、提前结束、取消、阻塞，以及计划与实际的差异…"
            />
          </section>
          <section className="review-v17-card review-v17-form-card">
            <label htmlFor="reviewV17Causes">
              03 · 产生这些偏差的原因是什么？
            </label>
            <textarea
              id="reviewV17Causes"
              placeholder="例如：估时过于乐观、任务拆分不足、外部依赖、临时事项…"
            />
          </section>
          <section className="review-v17-card review-v17-form-card">
            <label htmlFor="reviewV17Insights">
              04 · 本周期有哪些经验值得保留？
            </label>
            <textarea
              id="reviewV17Insights"
              placeholder="哪些方法有效？哪些做法需要停止或改变？…"
            />
          </section>
          <section className="review-v17-card review-v17-form-card review-v17-wide">
            <label htmlFor="reviewV17NextActions">
              05 · 下一周期准备采取什么行动？
            </label>
            <textarea
              id="reviewV17NextActions"
              placeholder="写下具体、可执行的调整。保存后可在下方创建改进追踪项…"
            />
          </section>
        </div>
        <div className="review-v17-action-row">
          <button className="secondary-button" id="reviewV17SaveDraft">
            保存草稿
          </button>
          <button className="primary-button" id="reviewV17Complete">
            完成本次复盘
          </button>
        </div>
      </section>
      <section
        className="review-v17-view"
        id="reviewV17History"
        role="tabpanel"
        aria-labelledby="reviewHistoryTab"
      >
        <div className="review-v17-section-head">
          <div>
            <h2>历史复盘</h2>
            <p>每次复盘独立保存，保留当时的数据快照与结论。</p>
          </div>
        </div>
        <div id="reviewV17HistoryList" className="review-v17-history-list" />
      </section>
      <section
        className="review-v17-view"
        id="reviewV17Improvements"
        role="tabpanel"
        aria-labelledby="reviewImprovementsTab"
      >
        <div className="review-v17-section-head">
          <div>
            <h2>改进追踪</h2>
            <p>把复盘结论转化为可检查的行动，不自动修改任务或日程。</p>
          </div>
          <button className="primary-button" id="reviewV17AddImprovement">
            ＋ 新建改进项
          </button>
        </div>
        <div
          id="reviewV17ImprovementList"
          className="review-v17-improvement-list"
        />
      </section>
    </section>
  );
}

export function Statistics({ active }: { active: boolean }) {
  return (
    <section
      id="statisticsPage"
      aria-label="统计"
      className={active ? "module-page active" : "module-page"}
    >
      <div className="module-heading review-v17-heading">
        <div>
          <h1>统计</h1>
          <p>查看任务、计划、时间投入和习惯记录。</p>
        </div>
        <div className="review-v17-period-tools">
          <label htmlFor="statisticsPeriod">统计周期</label>
          <select
            id="statisticsPeriod"
            className="module-select"
            defaultValue={"week"}
          >
            <option value="week">每周</option>
            <option value="day">每日</option>
            <option value="month">每月</option>
            <option value="custom">自定义周期</option>
          </select>
          <label className="review-v17-custom-date">
            开始 <input type="date" id="statisticsCustomStart" />
          </label>
          <label className="review-v17-custom-date">
            结束 <input type="date" id="statisticsCustomEnd" />
          </label>
          <button className="secondary-button" id="statisticsPrev">
            ← 上一周期
          </button>
          <button className="secondary-button" id="statisticsNext">
            下一周期 →
          </button>
        </div>
      </div>
      <section aria-label="数据分析" id="reviewV17Analytics">
        <div className="review-v17-section-head">
          <div>
            <h2>数据分析</h2>
            <p>独立查看客观数据，不要求填写复盘结论。</p>
          </div>
          <span
            className="review-v17-source-note"
            id="reviewV17AnalyticsRange"
          />
        </div>
        <div className="review-v17-kpis" id="reviewV17AnalyticsKpis" />
        <div className="review-v17-two-col">
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>每日计划与完成</strong>
                <small>仅统计周期内的计划记录</small>
              </div>
            </div>
            <div className="review-v17-bars" id="reviewV17DailyChart" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <strong>按标签统计已完成任务</strong>
            </div>
            <div id="statisticsTaskTags" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>计划执行结果</strong>
                <small>按 Plan 维度统计，不重复计数 Task</small>
              </div>
            </div>
            <div id="reviewV17PlanOutcomes" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>Session 时间质量</strong>
                <small>精确、估算与未记录分开呈现</small>
              </div>
            </div>
            <div id="reviewV17SessionQuality" />
          </section>
          <section className="review-v17-card">
            <div className="review-v17-card-head">
              <div>
                <strong>习惯实际记录</strong>
                <small>仅汇总实际提交的量词记录</small>
              </div>
            </div>
            <div id="reviewV17HabitAnalytics" />
          </section>
          <section className="review-v17-card review-v17-wide">
            <div className="review-v17-card-head">
              <div>
                <strong>本周期业务变更记录</strong>
                <small>
                  从 v1.7.1
                  起记录任务、计划、习惯、目标和候选事项的新增、修改、状态变化与删除
                </small>
              </div>
            </div>
            <div id="reviewV171EventLog" />
          </section>
        </div>
      </section>
    </section>
  );
}
