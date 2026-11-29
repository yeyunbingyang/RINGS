export function startGantt(planningBridge) {
  let db = planningBridge.read();
  let selectedDirection = planningBridge.getDirection() || "all";
  let selectedGoal = planningBridge.getGoal() || "";
  let toastTimer;

  function save(kind, item) {
    const saved = planningBridge.saveChange(kind, item);
    db = planningBridge.read();
    if (!saved) toast("记录已变更，请重新选择后再操作。");
    return saved;
  }

  function close() {
    document.querySelector("#modal").close();
  }

  function updateActiveButtons(selector, property, value) {
    for (const button of document.querySelectorAll(selector)) {
      const active = button.dataset[property] === value;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }

  function esc(s) {
    return String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }
  function toast(s) {
    let n = document.querySelector("#toast");
    n.textContent = s;
    n.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => n.classList.remove("show"), 1800);
  }
  const statusLabel = {
    active: "进行中",
    draft: "草稿",
    on_hold: "已暂停",
    completed: "已完成",
    cancelled: "已取消",
    archived: "已归档",
    not_started: "未开始",
    in_progress: "进行中",
    blocked: "受阻",
    ready: "准备就绪",
  };
  function badge(s) {
    let cl = ["active", "completed"].includes(s)
      ? "green"
      : ["on_hold", "not_started"].includes(s)
        ? "amber"
        : ["blocked", "cancelled"].includes(s)
          ? "red"
          : ["in_progress"].includes(s)
            ? "blue"
            : ["draft"].includes(s)
              ? "purple"
              : "";
    return `<span class="pill ${cl}">${statusLabel[s] || s}</span>`;
  }
  function dirName(id) {
    return db.directions.find((x) => x.id === id)?.title || "未归属方向";
  }
  function stagesOf(gid) {
    return db.stages
      .filter((x) => x.goalId === gid)
      .sort((a, b) => a.order - b.order);
  }
  function tasksOf(gid) {
    return db.tasks.filter((x) => x.goalId === gid);
  }
  function progress(g) {
    let ss = stagesOf(g.id);
    if (g.metricType === "milestone")
      return ss.length
        ? Math.round(
            (ss.filter((s) => s.status === "completed").length / ss.length) *
              100,
          )
        : 0;
    if (g.metricType === "number") {
      let b = +g.baseline || 0,
        c = +g.current || 0,
        t = +g.target || 0;
      if (t === b) return c === t ? 100 : 0;
      return Math.max(
        0,
        Math.min(
          100,
          Math.round((t > b ? (c - b) / (t - b) : (b - c) / (b - t)) * 100),
        ),
      );
    }
    if (g.metricType === "boolean") return g.achieved ? 100 : 0;
    return Math.max(0, Math.min(100, +g.manual || 0));
  }
  const GANTT = (() => {
    const $ = (s) => document.querySelector(s);
    const today = () => {
      const d = new Date();
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    };
    const fmt = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const parse = (v) => {
      if (!v) return null;
      const p = String(v).slice(0, 10).split("-").map(Number);
      if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
      return new Date(p[0], p[1] - 1, p[2]);
    };
    const onlyDate = (v) => (v ? String(v).slice(0, 10) : "");
    const addDays = (d, n) => {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    };
    const diff = (a, b) => Math.round((b - a) / 86400000);
    const shiftValue = (value, days) => {
      if (!value) return value;
      const s = String(value),
        suffix = s.length > 10 ? s.slice(10) : "";
      const d = parse(s);
      return d ? fmt(addDays(d, days)) + suffix : value;
    };
    let scale = "month",
      anchor = today(),
      mode = "all",
      expanded = new Set(db.goals.map((g) => g.id)),
      drag = null,
      suppressClick = false;
    function plansOf(taskId) {
      return (db.plans || []).filter(
        (p) =>
          p.taskId === taskId && !["cancelled", "archived"].includes(p.status),
      );
    }
    function activeStatus(s) {
      return !["completed", "cancelled", "archived"].includes(s || "");
    }
    function makeRange() {
      let start, end, px;
      if (scale === "week") {
        start = addDays(anchor, -14);
        end = addDays(start, 42);
        px = 30;
      } else if (scale === "month") {
        start = new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1);
        end = new Date(anchor.getFullYear(), anchor.getMonth() + 2, 1);
        px = 17;
      } else if (scale === "quarter") {
        const q = Math.floor(anchor.getMonth() / 3) * 3;
        start = new Date(anchor.getFullYear(), q - 3, 1);
        end = new Date(anchor.getFullYear(), q + 6, 1);
        px = 8;
      } else {
        start = new Date(anchor.getFullYear() - 1, 0, 1);
        end = new Date(anchor.getFullYear() + 2, 0, 1);
        px = 2.7;
      }
      return { start, end, px, days: diff(start, end) };
    }
    function renderHeader(r, width, todayX) {
      const head = $("#ganttTimeHead");
      let months = "",
        ticks = "";
      let cur = new Date(r.start.getFullYear(), r.start.getMonth(), 1);
      while (cur < r.end) {
        const next = new Date(cur.getFullYear(), cur.getMonth() + 1, 1),
          a = cur < r.start ? r.start : cur,
          b = next < r.end ? next : r.end,
          w = Math.max(1, diff(a, b) * r.px);
        months += `<div class="gantt-timecell major" style="width:${w}px">${cur.getFullYear()}年 ${cur.getMonth() + 1}月</div>`;
        cur = next;
      }
      const step =
        scale === "week"
          ? 1
          : scale === "month"
            ? 7
            : scale === "quarter"
              ? 30
              : 91;
      for (let i = 0; i < r.days; i += step) {
        const d = addDays(r.start, i),
          w = Math.min(step, r.days - i) * r.px,
          label =
            scale === "week"
              ? `${d.getMonth() + 1}/${d.getDate()}`
              : scale === "month"
                ? `${d.getMonth() + 1}/${d.getDate()}`
                : scale === "quarter"
                  ? `${d.getMonth() + 1}月`
                  : `${d.getFullYear()} Q${Math.floor(d.getMonth() / 3) + 1}`;
        ticks += `<div class="gantt-timecell" style="width:${w}px">${label}</div>`;
      }
      head.style.width = width + "px";
      head.innerHTML = `<div class="gantt-monthrow">${months}</div><div class="gantt-tickrow">${ticks}${todayX !== null ? `<div class="gantt-today" style="left:${todayX}px"></div>` : ""}</div>`;
      $("#ganttRangeLabel").textContent =
        `${fmt(r.start)} — ${fmt(addDays(r.end, -1))}`;
    }
    function barHTML(
      kind,
      id,
      title,
      startValue,
      endValue,
      progressValue,
      top,
      planId,
      r,
      width,
    ) {
      const s = parse(startValue),
        e = parse(endValue);
      if (!s || !e || e < s) return "";
      const rawLeft = diff(r.start, s) * r.px,
        rawRight = (diff(r.start, e) + 1) * r.px;
      if (rawRight <= 0 || rawLeft >= width) return "";
      const left = Math.max(0, rawLeft),
        right = Math.min(width, rawRight),
        w = Math.max(7, right - left),
        kindClass = kind === "plan" ? "plan" : kind;
      return `<div class="gantt-bar ${kindClass}" data-gantt-kind="${kind}" data-id="${id}" ${planId ? `data-plan-id="${planId}"` : ""} style="left:${left}px;width:${w}px;top:${top}px"><div class="gantt-bar-progress" style="width:${Math.max(0, Math.min(100, progressValue || 0))}%"></div><span class="gantt-resize left" data-gantt-resize="left"></span><span class="gantt-bar-label">${esc(title)}</span><span class="gantt-resize right" data-gantt-resize="right"></span></div>`;
    }
    function markerHTML(task, dateValue, r, width, top = 15) {
      const d = parse(dateValue);
      if (!d || d < r.start || d >= r.end) return "";
      const x = diff(r.start, d) * r.px + r.px / 2;
      const name = esc(`编辑 ${task.title} 的截止日期 · ${onlyDate(dateValue)}`);
      return `<button type="button" class="gantt-deadline" data-gantt-deadline="${esc(task.id)}" aria-label="${name}" title="${name}" style="left:${x}px;top:${top}px"></button>`;
    }
    function rowStatus(status) {
      return ["active", "in_progress", "completed"].includes(status)
        ? badge(status)
        : esc(statusLabel[status] || status || "未设置");
    }
    function startMarker(
      kind,
      item,
      value,
      r,
      { text = "计划开始", detail = "", top = 10, actual = false } = {},
    ) {
      const date = parse(value);
      if (!date || date < r.start || date >= r.end) return "";
      const label = `${text} · ${onlyDate(value)}${detail ? " " + detail : ""}`;
      return `<button type="button" class="gantt-start${actual ? " is-actual" : ""}" data-gantt-edit="${kind}" data-id="${esc(item.id)}"
      aria-label="${esc(item.title + " " + label)}" title="${esc(label)}"
      style="left:${(diff(r.start, date) + 0.5) * r.px}px;top:${top}px">${text}</button>`;
    }
    function goalRow(g, r, width, todayX) {
      const hasChildren = stagesOf(g.id).length || tasksOf(g.id).length,
        open = expanded.has(g.id),
        ongoing = g.goalType === "ongoing",
        p = ongoing ? 0 : progress(g);
      let bars = barHTML(
        "goal",
        g.id,
        g.title,
        g.startDate,
        g.dueDate,
        p,
        10,
        null,
        r,
        width,
      );
      if (!bars && g.dueDate) {
        const d = parse(g.dueDate);
        if (d && d >= r.start && d < r.end)
          bars = `<div class="gantt-deadline" data-gantt-due="goal" data-id="${g.id}" title="目标期限 · ${g.dueDate}" style="left:${diff(r.start, d) * r.px + r.px / 2}px;top:15px"></div>`;
      } else if (!bars && !g.dueDate) {
        bars = startMarker("goal", g, g.startDate, r, { text: "开始" });
      }
      const icon = '<span class="gantt-kind goal">◎</span>';
      return `<div class="gantt-row goal"><div class="gantt-row-label"><span class="gantt-indent"></span>${hasChildren && mode !== "goal" ? `<button class="gantt-caret" data-gantt-toggle="${g.id}">${open ? "▾" : "▸"}</button>` : '<span style="width:15px"></span>'}${icon}<div class="gantt-labelcopy"><button class="gantt-title" data-gantt-edit="goal" data-id="${g.id}" aria-current="${selectedGoal === g.id}">${esc(g.title)}</button><div class="gantt-meta">${rowStatus(g.status)} · ${ongoing ? "持续目标" : g.goalType === "outcome" ? "成果目标" : "目标"} · ${ongoing ? `已完成 ${stagesOf(g.id).filter((stage) => stage.status === "completed").length} 个阶段` : `${p}%`}</div></div></div><div class="gantt-track" data-gantt-track="1" data-row-type="goal" data-row-id="${g.id}">${todayX !== null ? `<div class="gantt-today" style="left:${todayX}px"></div>` : ""}${bars}</div></div>`;
    }
    function stageRow(s, g, r, width, todayX) {
      let bars = barHTML(
        "stage",
        s.id,
        s.title,
        s.startDate,
        s.dueDate,
        s.status === "completed" ? 100 : 0,
        10,
        null,
        r,
        width,
      );
      if (!bars && s.dueDate) {
        const d = parse(s.dueDate);
        if (d && d >= r.start && d < r.end)
          bars = `<div class="gantt-deadline" data-gantt-due="stage" data-id="${s.id}" title="阶段期限 · ${s.dueDate}" style="left:${diff(r.start, d) * r.px + r.px / 2}px;top:15px"></div>`;
      } else if (!bars && !s.dueDate) {
        bars = startMarker("stage", s, s.startDate, r);
      }
      return `<div class="gantt-row stage"><div class="gantt-row-label"><span class="gantt-indent" style="--gantt-indent:18px"></span><span style="width:15px"></span><span class="gantt-kind stage">▰</span><div class="gantt-labelcopy"><button class="gantt-title" data-gantt-edit="stage" data-id="${s.id}">${esc(s.title)}</button><div class="gantt-meta">${rowStatus(s.status)} · 阶段</div></div></div><div class="gantt-track" data-gantt-track="1" data-row-type="stage" data-row-id="${s.id}">${todayX !== null ? `<div class="gantt-today" style="left:${todayX}px"></div>` : ""}${bars}</div></div>`;
    }
    function taskRow(t, g, s, r, width, todayX) {
      const plans = plansOf(t.id),
        baseHeight = Math.max(43, 16 + plans.length * 22);
      const actual = t.actualStart,
        deadline = t.deadline || t.dueDate;
      const hasScheduledMark = plans.length > 0 || Boolean(deadline);
      const start = actual
        ? startMarker("task", t, actual.date, r, {
            text: actual.approximate ? "实际开始（估算）" : "实际开始",
            detail: actual.time,
            top: hasScheduledMark ? baseHeight - 1 : 10,
            actual: true,
          })
        : "";
      const rowHeight = baseHeight + (start && hasScheduledMark ? 24 : 0);
      let bars = plans
        .map((p, i) =>
          barHTML(
            "plan",
            t.id,
            plans.length > 1 ? `${t.title} · 计划${i + 1}` : t.title,
            p.startAt || p.startDate,
            p.endAt || p.endDate,
            t.status === "completed" ? 100 : 0,
            6 + i * 22,
            p.id,
            r,
            width,
          ),
        )
        .join("");
      const marker = deadline
        ? markerHTML(t, deadline, r, width, Math.max(14, (baseHeight - 10) / 2))
        : "";
      return `<div class="gantt-row task" style="min-height:${rowHeight}px"><div class="gantt-row-label" style="min-height:${rowHeight}px"><span class="gantt-indent" style="--gantt-indent:${s ? 38 : 20}px"></span><span style="width:15px"></span><span class="gantt-kind task">□</span><div class="gantt-labelcopy"><button class="gantt-title" data-gantt-edit="task" data-id="${t.id}">${esc(t.title)}</button><div class="gantt-meta">${rowStatus(t.status)} · 任务 · ${plans.length} 个计划</div></div></div><div class="gantt-track" style="min-height:${rowHeight}px" data-gantt-track="1" data-row-type="task" data-row-id="${t.id}">${todayX !== null ? `<div class="gantt-today" style="left:${todayX}px"></div>` : ""}${bars}${marker}${start}</div></div>`;
    }
    function directionRow(id, name, count) {
      return `<div class="gantt-row direction"><div class="gantt-row-label"><span class="gantt-kind" style="background:#eef2ee;color:#78867b">⌂</span>${esc(name)} <span class="gantt-meta">· ${count} 个目标</span></div><div class="gantt-track"></div></div>`;
    }
    function directionMatches(goal, filter) {
      return (
        filter === "all" ||
        Boolean(
          goal &&
          (filter === "_none"
            ? !goal.directionId
            : goal.directionId === filter),
        )
      );
    }
    function renderRows(r, width, todayX) {
      const q = $("#ganttSearch").value.trim().toLowerCase(),
        dir = $("#ganttDirectionFilter").value || "all",
        status = $("#ganttStatusFilter").value || "all";
      let goals = db.goals.filter(
        (g) =>
          directionMatches(g, dir) && (status === "all" || g.status === status),
      );
      if (q)
        goals = goals.filter((g) => {
          const stages = stagesOf(g.id),
            tasks = tasksOf(g.id);
          return (
            `${g.title} ${g.description || ""}`.toLowerCase().includes(q) ||
            stages.some((s) =>
              `${s.title} ${s.description || ""}`.toLowerCase().includes(q),
            ) ||
            tasks.some((t) =>
              `${t.title} ${t.description || ""}`.toLowerCase().includes(q),
            )
          );
        });
      let html = "",
        grouped = new Map();
      goals.forEach((g) => {
        const key = g.directionId || "_none";
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(g);
      });
      for (const [directionId, list] of grouped) {
        const name =
          directionId === "_none" ? "未归属方向" : dirName(directionId);
        html += directionRow(directionId, name, list.length);
        for (const g of list) {
          html += goalRow(g, r, width, todayX);
          if (mode === "goal" || !expanded.has(g.id)) continue;
          const stages = stagesOf(g.id);
          for (const s of stages) {
            html += stageRow(s, g, r, width, todayX);
            if (mode === "all") {
              db.tasks
                .filter((t) => t.goalId === g.id && t.stageId === s.id)
                .forEach((t) => (html += taskRow(t, g, s, r, width, todayX)));
            }
          }
          if (mode === "all") {
            db.tasks
              .filter(
                (t) =>
                  t.goalId === g.id &&
                  (!t.stageId || !stages.some((s) => s.id === t.stageId)),
              )
              .forEach((t) => (html += taskRow(t, g, null, r, width, todayX)));
          }
        }
      }
      if (mode === "all") {
        const orphans = dir === "all" ? db.tasks.filter((t) => !t.goalId) : [];
        if (orphans.length) {
          html += directionRow("_orphan", "未关联目标任务", orphans.length);
          orphans.forEach(
            (t) => (html += taskRow(t, null, null, r, width, todayX)),
          );
        }
      }
      $("#ganttRows").innerHTML =
        html ||
        '<div class="gantt-empty">没有符合当前筛选条件的规划事项。</div>';
    }
    function renderUnscheduled() {
      const dir = $("#ganttDirectionFilter").value || "all",
        q = $("#ganttSearch").value.trim().toLowerCase(),
        items = [];
      db.goals
        .filter(
          (g) =>
            directionMatches(g, dir) &&
            (g.goalType === "ongoing"
              ? !g.startDate && !g.dueDate
              : !g.startDate || !g.dueDate) &&
            (!q ||
              `${g.title} ${g.description || ""}`.toLowerCase().includes(q)),
        )
        .forEach((g) => items.push({ type: "goal", id: g.id, title: g.title }));
      db.stages
        .filter((s) => {
          const g = db.goals.find((x) => x.id === s.goalId);
          return (
            g &&
            directionMatches(g, dir) &&
            (!s.startDate || !s.dueDate) &&
            (!q ||
              `${s.title} ${s.description || ""} ${g.title}`
                .toLowerCase()
                .includes(q))
          );
        })
        .forEach((s) =>
          items.push({ type: "stage", id: s.id, title: s.title }),
        );
      db.tasks
        .filter(
          (t) =>
            activeStatus(t.status) &&
            !plansOf(t.id).length &&
            (dir === "all" ||
              directionMatches(
                db.goals.find((g) => g.id === t.goalId),
                dir,
              )) &&
            (!q ||
              `${t.title} ${t.description || ""}`.toLowerCase().includes(q)),
        )
        .forEach((t) => items.push({ type: "task", id: t.id, title: t.title }));
      $("#ganttUnscheduledCount").textContent = items.length;
      $("#ganttUnscheduledList").innerHTML = items.length
        ? items
            .map(
              (x) =>
                `<div class="gantt-unscheduled-item" draggable="true" data-gantt-unscheduled="${x.type}" data-id="${esc(x.id)}"><span class="gantt-kind ${x.type}">${x.type === "goal" ? "◎" : x.type === "stage" ? "▰" : "□"}</span><span>${esc(x.title)}</span>${x.type === "task" ? '<button type="button" class="btn small" data-gantt-schedule-task="' + esc(x.id) + '">去调度</button>' : ""}</div>`,
            )
            .join("")
        : '<div class="gantt-unscheduled-empty">暂无未排期事项。已排期任务会显示在对应目标 / 阶段下方。</div>';
    }
    let firstVisibleRender = true;
    function scrollToToday(range) {
      const scroller = $("#ganttScroll"),
        chart = $("#ganttChart");
      const labelWidth =
        parseFloat(
          getComputedStyle(chart).getPropertyValue("--gantt-label-width"),
        ) || 0;
      const available = scroller.clientWidth - labelWidth;
      if (available <= 0) return;
      firstVisibleRender = false;
      const offset = diff(range.start, today());
      if (offset >= 0 && offset < range.days)
        scroller.scrollLeft = Math.max(
          0,
          (offset + 0.5) * range.px - available * 0.3,
        );
    }
    function render() {
      const host = $("#ganttChart");
      if (!host) return;
      const dir = $("#ganttDirectionFilter");
      dir.innerHTML =
        '<option value="all">全部方向</option><option value="_none">未归属方向</option>' +
        db.directions
          .map((d) => `<option value="${esc(d.id)}">${esc(d.title)}</option>`)
          .join("");
      dir.value = selectedDirection;
      if (!dir.value) dir.value = "all";
      const r = makeRange(),
        width = r.days * r.px,
        todayDate = today(),
        todayOffset = diff(r.start, todayDate),
        todayX =
          todayOffset >= 0 && todayOffset < r.days ? todayOffset * r.px : null;
      host.style.setProperty("--gantt-timeline-width", width + "px");
      host.style.setProperty("--gantt-day-width", r.px + "px");
      host.style.width = `calc(var(--gantt-label-width) + ${width}px)`;
      renderHeader(r, width, todayX);
      renderRows(r, width, todayX);
      renderUnscheduled();
      if (firstVisibleRender) scrollToToday(r);
    }
    function deadlineForm(task) {
      const dialog = $("#modal");
      const form = $("#modalForm");
      $("#ganttDeadlineTask").textContent = task.title;
      $("#ganttDeadlineDate").value = task.deadline || task.dueDate || "";
      form.onsubmit = (event) => {
        event.preventDefault();
        const saved = save("deadline", {
          ...task,
          deadline: $("#ganttDeadlineDate").value,
        });
        close();
        render();
        if (saved) toast("截止日期已更新");
      };
      dialog.showModal();
    }
    function edit(type, id) {
      if (type === "goal" || type === "task")
        planningBridge.openRecordEditor(type, id);
      if (type === "stage") {
        const stage = db.stages.find((item) => item.id === id);
        if (stage) planningBridge.openStageEditor(stage.goalId, id);
      }
    }
    function shiftRange(delta) {
      if (scale === "week") anchor = addDays(anchor, delta * 21);
      else if (scale === "month")
        anchor = new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
      else if (scale === "quarter")
        anchor = new Date(
          anchor.getFullYear(),
          anchor.getMonth() + delta * 3,
          1,
        );
      else
        anchor = new Date(anchor.getFullYear() + delta, anchor.getMonth(), 1);
      render();
    }
    function updateDate(kind, id, edge, delta, planId) {
      let item;
      if (kind === "goal") item = db.goals.find((x) => x.id === id);
      else if (kind === "stage") item = db.stages.find((x) => x.id === id);
      else if (kind === "plan") item = db.plans.find((x) => x.id === planId);
      else if (kind === "deadline") item = db.tasks.find((x) => x.id === id);
      if (!item) return;
      let a, b;
      if (kind === "goal" || kind === "stage") {
        a = "startDate";
        b = "dueDate";
      } else if (kind === "plan") {
        a = "startAt";
        b = "endAt";
      } else {
        a = item.deadline ? "deadline" : "dueDate";
        if (!item[a]) a = "deadline";
      }
      if (kind === "deadline") {
        item.deadline = shiftValue(item[a] || fmt(today()), delta);
      } else if (edge === "move") {
        if (item[a]) item[a] = shiftValue(item[a], delta);
        if (item[b]) item[b] = shiftValue(item[b], delta);
      } else if (edge === "left") {
        if (!item[a]) item[a] = item[b] || fmt(today());
        item[a] = shiftValue(item[a], delta);
        if (item[b] && parse(item[a]) > parse(item[b])) item[a] = item[b];
      } else {
        if (!item[b]) item[b] = item[a] || fmt(today());
        item[b] = shiftValue(item[b], delta);
        if (item[a] && parse(item[b]) < parse(item[a])) item[b] = item[a];
      }
      save(kind, item);
      render();
    }
    function pointerDown(e) {
      const deadline = e.target.closest("[data-gantt-deadline]"),
        bar = e.target.closest(".gantt-bar");
      if (!deadline && !bar) return;
      const kind = deadline ? "deadline" : bar.dataset.ganttKind,
        id = deadline ? deadline.dataset.ganttDeadline : bar.dataset.id,
        edge = deadline
          ? "move"
          : e.target.closest("[data-gantt-resize]")?.dataset.ganttResize ||
            "move";
      drag = {
        kind,
        id,
        planId: bar?.dataset.planId || null,
        edge,
        startX: e.clientX,
        delta: 0,
        px: makeRange().px,
        bar: deadline || bar,
      };
      e.preventDefault();
    }
    function pointerMove(e) {
      if (!drag) return;
      drag.delta = Math.round((e.clientX - drag.startX) / drag.px);
      if (drag.bar)
        drag.bar.style.transform = `translateX(${drag.delta * drag.px}px)`;
    }
    function pointerUp() {
      if (!drag) return;
      const d = drag.delta,
        s = drag;
      drag = null;
      if (s.bar) s.bar.style.transform = "";
      if (d) {
        updateDate(s.kind, s.id, s.edge, d, s.planId);
        suppressClick = true;
        setTimeout(() => (suppressClick = false), 0);
      }
    }
    function handleClick(e) {
      if (suppressClick) return;
      const toggle = e.target.closest("[data-gantt-toggle]");
      if (toggle) {
        const id = toggle.dataset.ganttToggle;
        selectedGoal = id;
        planningBridge.selectGoal(id);
        expanded.has(id) ? expanded.delete(id) : expanded.add(id);
        render();
        $(`[data-gantt-toggle="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
        return;
      }
      const deadline = e.target.closest("[data-gantt-deadline]");
      if (deadline) {
        const t = db.tasks.find((x) => x.id === deadline.dataset.ganttDeadline);
        if (t) deadlineForm(t);
        return;
      }
      const due = e.target.closest("[data-gantt-due]");
      if (due) {
        const type = due.dataset.ganttDue,
          id = due.dataset.id;
        edit(type, id);
        return;
      }
      const editButton = e.target.closest("[data-gantt-edit]");
      if (editButton) {
        if (editButton.dataset.ganttEdit === "goal") {
          selectedGoal = editButton.dataset.id;
          planningBridge.selectGoal(selectedGoal);
        }
        edit(editButton.dataset.ganttEdit, editButton.dataset.id);
        return;
      }
      const bar = e.target.closest(".gantt-bar");
      if (bar) {
        if (bar.dataset.ganttKind === "plan") {
          const p = db.plans.find((x) => x.id === bar.dataset.planId),
            t = db.tasks.find((x) => x.id === bar.dataset.id);
          if (p && t) planningBridge.openSchedule(t.id, p.id);
        } else edit(bar.dataset.ganttKind, bar.dataset.id);
      }
    }
    function dropOnTrack(e) {
      const track = e.target.closest("[data-gantt-track]");
      if (!track) return;
      e.preventDefault();
      let payload;
      try {
        payload = JSON.parse(e.dataTransfer.getData("text/plain"));
      } catch {
        return;
      }
      const range = makeRange(),
        x = e.clientX - track.getBoundingClientRect().left;
      const day = Math.max(
          0,
          Math.min(range.days - 1, Math.floor(x / range.px)),
        ),
        date = fmt(addDays(range.start, day));
      const { type, id } = payload || {};
      let item;
      if (type === "task") {
        if (db.tasks.some((task) => task.id === id))
          planningBridge.openSchedule(id, null, date);
        return;
      } else if (type === "goal" || type === "stage") {
        item = (type === "goal" ? db.goals : db.stages).find(
          (entry) => entry.id === id,
        );
        if (!item) return;
        item.startDate = date;
        if (item.dueDate && parse(item.dueDate) < parse(date))
          item.dueDate = fmt(addDays(parse(date), type === "goal" ? 13 : 6));
        else if (
          !item.dueDate &&
          !(type === "goal" && item.goalType === "ongoing")
        )
          item.dueDate = fmt(addDays(parse(date), type === "goal" ? 13 : 6));
      } else return;
      const saved = save(type, item);
      render();
      if (saved) toast("已保存规划日期。");
    }
    function init() {
      const rows = $("#ganttRows"),
        uns = $("#ganttUnscheduledList");
      rows.addEventListener("pointerdown", pointerDown);
      document.addEventListener("pointermove", pointerMove);
      document.addEventListener("pointerup", pointerUp);
      rows.addEventListener("click", handleClick);
      rows.addEventListener("dragover", (e) => {
        if (e.target.closest("[data-gantt-track]")) e.preventDefault();
      });
      rows.addEventListener("drop", dropOnTrack);
      uns.addEventListener("click", (e) => {
        const item = e.target.closest("[data-gantt-schedule-task]");
        if (item) planningBridge.openSchedule(item.dataset.ganttScheduleTask);
      });
      uns.addEventListener("dragstart", (e) => {
        const item = e.target.closest("[data-gantt-unscheduled]");
        if (!item) return;
        e.dataTransfer.setData(
          "text/plain",
          JSON.stringify({
            type: item.dataset.ganttUnscheduled,
            id: item.dataset.id,
          }),
        );
        e.dataTransfer.effectAllowed = "move";
      });
      $("#ganttSearch").addEventListener("input", render);
      $("#ganttDirectionFilter").addEventListener("change", (e) => {
        selectedDirection = e.target.value;
        planningBridge.selectDirection(selectedDirection);
        render();
      });
      $("#ganttStatusFilter").addEventListener("change", render);
      {
        const filter = $("#ganttStatusFilter"),
          list = $("#ganttEmbeddedStatus");
        for (const option of filter.options) {
          if (option.value === "cancelled") continue;
          const button = document.createElement("button");
          button.type = "button";
          button.className = "btn small";
          button.textContent =
            option.value === "all" ? "全部状态" : option.textContent;
          button.setAttribute(
            "aria-pressed",
            String(filter.value === option.value),
          );
          button.onclick = () => {
            filter.value = option.value;
            for (const item of list.children)
              item.setAttribute("aria-pressed", String(item === button));
            render();
          };
          list.append(button);
        }
        list.hidden = false;
      }
    }
    function action(a, v) {
      if (a === "prev") shiftRange(-1);
      else if (a === "next") shiftRange(1);
      else if (a === "today") {
        anchor = today();
        render();
        scrollToToday(makeRange());
      } else if (a === "expand") {
        db.goals.forEach((g) => expanded.add(g.id));
        render();
      } else if (a === "collapse") {
        expanded.clear();
        render();
      } else if (a === "scale") {
        scale = v;
        updateActiveButtons("[data-gantt-scale]", "ganttScale", scale);
        render();
      } else if (a === "mode") {
        mode = v;
        updateActiveButtons("[data-gantt-mode]", "ganttMode", mode);
        render();
      }
    }
    return { init, render, action, edit, revealGoal: (id) => expanded.add(id) };
  })();
  window.closeRingsGanttDialog = close;
  window.refreshRingsGantt = (direction, goal) => {
    db = planningBridge.read();
    selectedDirection = direction;
    selectedGoal = goal;
    if (goal) GANTT.revealGoal(goal);
    GANTT.render();
  };

  document.addEventListener("dblclick", (event) => {
    if (event.target.closest("button, input, select, textarea, a")) return;
    const row = event.target.closest(
      "[data-gantt-unscheduled], .gantt-row-label",
    );
    if (!row) return;
    const item = row.querySelector("[data-gantt-edit]");
    const type = row.dataset.ganttUnscheduled || item?.dataset.ganttEdit;
    const id = row.dataset.id || item?.dataset.id;
    if (type && id) GANTT.edit(type, id);
  });

  document.addEventListener("click", (event) => {
    const scale = event.target.closest("[data-gantt-scale]");
    const mode = event.target.closest("[data-gantt-mode]");
    const action = event.target.closest("[data-gantt-action]");
    if (scale) GANTT.action("scale", scale.dataset.ganttScale);
    if (mode) GANTT.action("mode", mode.dataset.ganttMode);
    if (action) GANTT.action(action.dataset.ganttAction);
    if (event.target.closest("[data-gantt-close]")) close();
  });

  GANTT.init();
  GANTT.render();
}
