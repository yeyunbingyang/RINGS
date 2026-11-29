import { ringsStorage } from "./workspace-storage.js";
import { workspaceData } from "./workspace-data.js";
import { createWorkspaceDialogs } from "./workspace-dialogs";

export async function startWorkspace({ initialPage, showPage, updateSummary, updateCandidateList, selectCandidate }) {
  await ringsStorage.open();
  const safeStorageGet=ringsStorage.get;
  const safeStorageSet=ringsStorage.set;
  const safeStorageRemove=ringsStorage.remove;
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const dialogs = createWorkspaceDialogs($('.app'));
  const DAY_MINUTES=24*60, DAY_SLOT_MINUTES=15;
  let HOUR_HEIGHT = 48;
  const pad = n => String(n).padStart(2,'0');
  const toISO = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const fromISO = s => { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); };
  const addDays = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };
  const fmtDate = d => `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;
  const weekday = d => ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][d.getDay()];
  const minutesText = m => `${pad(Math.floor(m/60))}:${pad(m%60)}`;
  const dateLabel = d => `${d.getMonth()+1}月${d.getDate()}日`;
  let selectedDate = new Date();
  let currentView = 'day';
  let activeFilter = 'all';
  let appPreferences={weekStart:1,defaultEstimate:45,showNavCounts:true};
  let reviewSchedule={};
  let selectedCreateType = 'candidate';
  let showCreateTypePicker = true;
  let lockCaptureCategory = false;
  let selectedTaskKind = 'standard';
  let selectedPlanMode = 'backlog';
  let toastTimer;
  let draggedTaskId = null;
  let editingTaskId = null;
  let candidateCount = 4;
  let candidates = [
    {id:'c-demo-1',title:'研究一种新的 AI 图像编辑工作流',category:'idea',context:'评估是否值得加入当前 ComfyUI 工作流。',tags:['AI','研究'],status:'待整理',createdAt:new Date().toISOString(),materials:[]},
    {id:'c-demo-2',title:'整理 RINGS 导航自定义交互参考',category:'lead',context:'收集可借鉴的侧边栏拖拽排序与快捷操作管理方式。',tags:['RINGS','产品设计'],status:'已保留',createdAt:new Date().toISOString(),materials:[]},
    {id:'c-demo-3',title:'任务与习惯的历史数据如何分别统计？',category:'question',context:'需要明确两类数据的统计口径。',tags:['RINGS'],status:'待整理',createdAt:new Date().toISOString(),materials:[]},
    {id:'c-demo-4',title:'RINGS 交互设计参考资料',category:'resource',context:'保留后续评审时使用。',tags:['RINGS','资料'],status:'已保留',createdAt:new Date().toISOString(),materials:[{name:'参考页面',url:'https://github.com/'}]}
  ];
  let habits = [
    {id:'h1',title:'阅读',description:'每日阅读并记录实际时长',frequency:'每天',target:30,unit:'分钟',actual:20,history:[{date:'2026-11-18',value:20}],steps:['选取阅读材料','专注阅读','记录时长'],status:'active'},
    {id:'h2',title:'跑步',description:'保持每周跑步习惯',frequency:'每周',target:5,unit:'公里',actual:3.2,history:[{date:'2026-11-18',value:3.2}],steps:['热身','跑步','拉伸'],status:'active'},
    {id:'h3',title:'英语听力',description:'每日听力训练',frequency:'工作日',target:20,unit:'分钟',actual:20,history:[{date:'2026-11-18',value:20}],steps:['选择材料','听力练习'],status:'active'}
  ];
  let workspaceOrder={};
  const workNavigation=[
    {id:'task-management',label:'任务管理',visible:true,group:'工作区'},
    {id:'gantt',label:'甘特图',visible:true,group:'工作区'}
  ];
  function ensureWorkNavigation(){
    const sidebar=navConfig.sidebar;
    const planningPosition=sidebar.findIndex(item=>item.id==='planning');
    const missing=workNavigation.filter(item=>!sidebar.some(saved=>saved.id===item.id));
    sidebar.splice(planningPosition<0?sidebar.length:planningPosition+1,0,...missing.map(item=>({...item})));
  }
  let execFilter='all', candidateFilter='all', newExecKind='task', activeSettingsTab='sidebar';
  const defaultStatisticsNavigation={id:'statistics',label:'统计',visible:true,group:'工作区'};
  const defaultDevelopmentNavigation={id:'development',label:'开发地图',visible:true,group:'回顾与管理'};
  const defaultTrashNavigation={id:'trash',label:'回收站',visible:true,group:'回顾与管理'};
  let navConfig = {sidebar:[
    {id:'home',label:'调度首页',visible:true,group:'工作区'},
    {id:'candidate',label:'候选事项',visible:true,group:'工作区'},
    {id:'planning',label:'执行规划',visible:true,group:'工作区'},
    {id:'review',label:'复盘',visible:true,group:'工作区'},
    {...defaultStatisticsNavigation},
    {...defaultDevelopmentNavigation},
    {id:'settings',label:'设置',visible:true,group:'回顾与管理'},
    {...defaultTrashNavigation}
  ],top:[
    {id:'capture',label:'快速捕捉',visible:true},
    {id:'resource',label:'收藏资料',visible:true},
    {id:'task',label:'新建任务',visible:true},
    {id:'goal',label:'新建目标',visible:true},
    {id:'habit',label:'新建习惯',visible:false},
    {id:'event',label:'新建日历事件',visible:false},
    {id:'focus',label:'全屏专注',visible:false},
    {id:'help',label:'帮助',visible:true}
  ]};
  let goals = [
    {id:'g-demo-1',title:'完善 RINGS v2.3.0 需求与原型',context:'完成核心页面的信息架构、交互和验收。',dueDate:'2026-11-30',status:'进行中',stages:[{title:'候选事项页面重设计',done:true},{title:'执行管理页面重设计',done:true},{title:'规划与复盘页面完善',done:false},{title:'全局设置与导航联调',done:false},{title:'完整原型验收',done:false}],createdAt:'2026-11-15T09:00:00.000Z'},
    {id:'g-demo-2',title:'建立 RINGS 稳定的数据管理基础',context:'梳理目标、任务、习惯、日历与复盘之间的数据关系。',dueDate:'2026-12-08',status:'进行中',stages:[{title:'梳理核心数据对象',done:true},{title:'明确目标与阶段关联',done:false},{title:'完善本地数据持久化',done:false}],createdAt:'2026-11-16T09:00:00.000Z'}
  ];
  const candidateTypeName={
    memo:'备忘',resource:'资料',idea:'想法',wish:'愿望',lead:'待办种子',
    question:'问题',decision:'待决策',commitment:'承诺',event:'事件',waiting:'等待'
  };
  const candidateTypeAliases={todo:'lead',reference:'memo','task candidate':'lead',issue:'question'};
  function candidateCategory(value){
    const key=String(value??'').trim().toLowerCase();
    return Object.hasOwn(candidateTypeName,key)?key:Object.hasOwn(candidateTypeAliases,key)?candidateTypeAliases[key]:'memo';
  }
  let selectedCandidateCategory = 'memo';
  let tagCatalog = null;

  let tasks = [
    {id:'t1',title:'整理 RINGS 首页信息架构',estimate:45,priority:'high',goal:'产品设计',deadline:'11月18日'},
    {id:'t2',title:'完善 Candidate 分类规则',estimate:60,priority:'medium',goal:'产品设计',deadline:'11月20日'},
    {id:'t3',title:'阅读产品设计参考资料',estimate:30,priority:'low',goal:'个人成长',deadline:'无期限'},
    {id:'t4',title:'整理本周工作资料',estimate:45,priority:'medium',goal:'工作管理',deadline:'11月21日'},
    {id:'t5',title:'准备本周复盘',estimate:30,priority:'medium',goal:'个人成长',deadline:'11月22日'}
  ];
  let plans = [
    {id:'p1',taskId:'',title:'晨间整理与今日规划',date:'2026-11-17',start:8*60+30,duration:30,type:'task',done:true,meta:'今日启动'},
    {id:'p2',taskId:'',title:'RINGS 产品结构梳理',date:'2026-11-17',start:9*60+30,duration:60,type:'task',done:false,meta:'产品设计'},
    {id:'p3',taskId:'',title:'首页原型设计',date:'2026-11-17',start:11*60,duration:90,type:'task',done:false,meta:'核心工作'},
    {id:'p4',taskId:'',title:'午间休息',date:'2026-11-17',start:13*60+30,duration:60,type:'event',done:false,meta:'个人时间'},
    {id:'p5',taskId:'',title:'Candidate 分类与流程',date:'2026-11-17',start:15*60,duration:60,type:'task',done:false,meta:'产品设计'},
    {id:'p6',taskId:'',title:'户外散步',date:'2026-11-17',start:17*60,duration:30,type:'habit',done:false,meta:'每日习惯'},
    {id:'p7',taskId:'',title:'周计划整理',date:'2026-11-19',start:10*60,duration:60,type:'task',done:false,meta:'每周规划'},
    {id:'p8',taskId:'',title:'项目沟通会议',date:'2026-11-20',start:14*60,duration:60,type:'event',done:false,meta:'日历事件'}
  ];

  const RINGS_DATA_KEY='rings-data-v171';
  let recycleBin=[];
  let directions=[];
  let ganttContext={};
  let dataHydrated=false;
  let reloadingImportedWorkspace=false;

  function makeId(prefix){
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
  }

  const TASK_STATUS_LABELS={
    not_started:'未开始',in_progress:'进行中',blocked:'已阻塞',
    completed:'已完成',cancelled:'已取消',abandoned:'已废弃',archived:'已归档'
  };
  const TASK_STATUS_ICONS={not_started:'○',in_progress:'▶',blocked:'‖',completed:'✓',cancelled:'×',abandoned:'−',archived:'↓',draft:'◇',on_hold:'‖',interrupted:'‖'};
  function taskStatus(t){
    if(!t)return 'not_started';
    if(t.status&&TASK_STATUS_LABELS[t.status])return t.status;
    return t.done?'completed':'not_started';
  }
  function taskSubtasks(task){
    const rows=Array.isArray(task.subtasks)?task.subtasks:[];
    if(rows.every(row=>row&&typeof row==='object'&&row.id&&row.parentTaskId===task.id))return rows;
    task.subtasks=rows.flatMap(row=>{
      const title=String(typeof row==='string'?row:row?.title??'').trim();
      if(!title)return [];
      return [{status:'not_started',estimate:task.estimate||45,executionSessions:[],
        ...((row&&typeof row==='object')?row:{}),id:row?.id||makeId('sub'),title,parentTaskId:task.id}];
    });
    return task.subtasks;
  }
  function allExecutionTasks(){
    return tasks.flatMap(task=>[task,...taskSubtasks(task)]);
  }
  function executionTask(id){
    return allExecutionTasks().find(task=>task.id===id);
  }
  function parentOfSubtask(task){
    return task?.parentTaskId?tasks.find(parent=>parent.id===task.parentTaskId):null;
  }
  function executionTitle(task){
    const parent=parentOfSubtask(task);
    return parent?`${parent.title} › ${task.title}`:task.title;
  }
  function hasActiveSubtasks(task){
    return taskSubtasks(task).some(activeExecutionSession);
  }
  function validateSubtaskRemoval(task,rows){
    const ids=new Set(rows.map(row=>row.id));
    return taskSubtasks(task).every(row=>ids.has(row.id)||(
      !row.done&&!row.executionSessions?.length&&!taskPlanList(row).length));
  }
  function activeExecutionSession(task){
    return (task?.executionSessions||[]).find(session=>session.startedAt&&!session.endedAt&&!session.closedAt)||null;
  }
  function closeExecutionSegment(session,at,finished=false){
    const reviewLimit=Date.parse(session.reviewTimerEndsAt);
    if(Number.isFinite(reviewLimit)&&Date.parse(at)>reviewLimit)at=session.reviewTimerEndsAt;
    session.closedAt=at;
    session.lastHeartbeatAt=at;
    session.endedAt=finished&&session.timeAccuracy!=='unknown'?at:null;
    session.actualDurationMin=session.timeAccuracy==='unknown'?null:Math.max(0,(Date.parse(at)-Date.parse(session.startedAt))/60000);
  }
  function setTaskStatus(t,status,reason=''){
    if(!t)return;
    const previous=taskStatus(t);
    if(['blocked','cancelled','abandoned','completed','archived'].includes(status)){
      const active=activeExecutionSession(t);
      if(active){
        const ended=new Date().toISOString();
        closeExecutionSegment(active,ended,status==='completed');
        if(status==='completed'||status==='cancelled')t.actualEndAt=ended;
      }
    }
    t.status=status;
    t.done=status==='completed';
    if(status==='in_progress'&&!t.actualStartAt)t.actualStartAt=new Date().toISOString();
    if(['cancelled','abandoned','completed'].includes(status)&&!t.actualEndAt)t.actualEndAt=new Date().toISOString();
    if(reason)t.statusReason=reason;
    const cancelling=status==='cancelled'&&!(previous==='archived'&&t.previousArchiveStatus==='cancelled');
    const restarting=previous==='cancelled'&&['not_started','in_progress','blocked'].includes(status);
    if(previous!==status&&(cancelling||restarting)){
      if(status==='cancelled')t.statusReason=reason;
      else{t.statusReason='';t.actualEndAt=null;}
      const affected=[t,...taskSubtasks(t)];
      for(const task of affected){
        for(const plan of taskPlanList(task)){
          if(status==='cancelled'&&!plan.done&&!['cancelled','abandoned','archived'].includes(plan.status)){
            plan.statusBeforeTaskCancel=plan.status||null;
            plan.status='cancelled';
          }else if(status!=='cancelled'&&Object.hasOwn(plan,'statusBeforeTaskCancel')){
            if(plan.statusBeforeTaskCancel)plan.status=plan.statusBeforeTaskCancel;
            else delete plan.status;
            delete plan.statusBeforeTaskCancel;
          }
        }
      }
    }
  }
  function updateExecutionCompletion(task,completed){
    if(!task||['cancelled','abandoned','archived'].includes(taskStatus(task)))return false;
    if(completed&&hasActiveSubtasks(task)){
      showToast('请先结束正在执行的子任务。');
      return false;
    }
    const quick=activeExecutionSession(task)?.source==='quick_dispatch';
    setTaskStatus(task,completed?'completed':'not_started');
    const actualEnd=actualTaskTimes(task).end;
    task.actualEndAt=completed&&actualEnd!==null?new Date(actualEnd).toISOString():null;
    if(!completed||!quick)for(const plan of taskPlanList(task))plan.done=completed;
    renderAll();
    if(['execution','task-management'].includes(activeModulePage))renderExecutionPage();
    if(activeModulePage==='planning')renderPlanningPage();
    if(activeModulePage==='review')renderReviewPage();
    if(activeModulePage==='statistics')renderStatisticsPage();
    showToast(completed?'任务已完成。':'任务已恢复为未开始。');
    return true;
  }
  function ensureTaskExecutionModel(t){
    if(!t)return;
    t.status=taskStatus(t);
    t.executionSessions=Array.isArray(t.executionSessions)?t.executionSessions:[];
    t.thoughts=Array.isArray(t.thoughts)?t.thoughts:[];
    if(t.done&&t.status!=='completed')t.status='completed';
    if(t.status==='completed')t.done=true;
    if(t.status!=='completed')t.done=false;
  }
  function taskPlanList(t){
    return plans.filter(p=>p.type==='task'&&p.taskId===t.id).sort((a,b)=>String(a.date).localeCompare(String(b.date))||a.start-b.start);
  }
  function latestTaskPlan(t,includeCancelled=false){
    return taskPlanList(t).findLast(plan=>includeCancelled||plan.status!=='cancelled')||null;
  }
  function planEndDateTime(plan){
    if(!plan)return null;
    const end=fromISO(plan.date);
    end.setMinutes(Number(plan.start)+Number(plan.duration));
    return end;
  }
  function taskOverdue(t,now=new Date()){
    const st=taskStatus(t);
    if(['completed','cancelled','abandoned','archived'].includes(st))return false;
    const p=latestTaskPlan(t),end=planEndDateTime(p);
    return !!end&&end<now;
  }
  function taskTimingOutcome(t){
    const p=latestTaskPlan(t),end=t?.actualEndAt?new Date(t.actualEndAt):null,planned=p?planEndDateTime(p):null;
    if(!end||!planned)return 'unknown';
    const diff=end-planned;
    if(Math.abs(diff)<=5*60*1000)return 'on_time';
    return diff<0?'early':'late';
  }
  function timingOutcomeLabel(t){
    const outcome=taskTimingOutcome(t);
    return outcome==='early'?'提前完成':outcome==='late'?'超时完成':outcome==='on_time'?'按时完成':'时间未确认';
  }
  function formatDurationMinutes(minutes){
    if(minutes==null||Number.isNaN(Number(minutes)))return '—';
    const n=Math.max(0,Math.round(Number(minutes)));
    if(n<60)return `${n} 分钟`;
    const h=Math.floor(n/60),m=n%60;
    return m?`${h} 小时 ${m} 分钟`:`${h} 小时`;
  }
  function taskActualMinutes(t){
    const children=taskSubtasks(t);
    if(children.length){
      const sessions=[...(t.executionSessions||[]),...children.flatMap(child=>child.executionSessions||[])];
      return executionOccupiedMinutes(sessions)+sessions.reduce((sum,session)=>{
        const hasInterval=session.startedAt&&(session.closedAt||session.endedAt);
        return hasInterval||session.timeAccuracy==='unknown'?sum:sum+Number(session.actualDurationMin||0);
      },0);
    }
    return (t.executionSessions||[]).reduce((sum,s)=>{
      if(s.actualDurationMin!=null)return sum+Number(s.actualDurationMin||0);
      if(s.startedAt&&s.endedAt)return sum+Math.max(0,(new Date(s.endedAt)-new Date(s.startedAt))/60000);
      return sum;
    },0);
  }
  function taskDisplayState(task){
    const state=taskStatus(task);
    const last=task.executionSessions?.at(-1);
    return state==='in_progress'&&!activeExecutionSession(task)&&last?.startedAt&&(last.closedAt||last.endedAt)?'interrupted':state;
  }
  function taskDisplayLabel(state){
    return state==='interrupted'?'已中断':TASK_STATUS_LABELS[state];
  }
  function taskStatusChip(t){
    const state=taskDisplayState(t);
    return workStatusChip(state,taskDisplayLabel(state));
  }
  function taskScheduleButton(task){
    return `<button type="button" data-schedule-work-item="${escapeHTML(task.id)}">去调度</button>`;
  }
  function workStatusChip(state,label){
    const icon=TASK_STATUS_ICONS[state];
    return `<span class="task-status-chip" data-work-state="${state}"><span class="task-status-icon" aria-hidden="true">${icon}</span>${escapeHTML(label)}</span>`;
  }
  function taskTimeChip(t){
    const st=taskStatus(t);
    if(taskOverdue(t)&&st!=='completed')return '<span class="task-time-flag">● 计划超时</span>';
    if(st!=='completed')return '';
    const outcome=taskTimingOutcome(t);
    if(['early','late','on_time'].includes(outcome))return `<span class="task-time-flag">◷ ${timingOutcomeLabel(t)}</span>`;
    return '';
  }
  function taskStateFilterMatch(t,status){
    const st=taskStatus(t);
    if(status==='all')return st!=='archived';
    if(status==='any')return true;
    if(st==='archived')return status==='archived';
    if(status==='active')return !['completed','cancelled','abandoned'].includes(st);
    if(status==='done'||status==='completed')return st==='completed';
    if(status==='unscheduled')return st!=='completed'&&st!=='cancelled'&&st!=='abandoned'&&!taskIsScheduled(t);
    if(status==='overdue')return taskOverdue(t);
    return taskDisplayState(t)===status;
  }
  function appendTaskThought(t,textValue){
    const value=String(textValue||'').trim();if(!t||!value)return false;
    ensureTaskExecutionModel(t);
    t.thoughts.push({id:makeId('th'),text:value,createdAt:new Date().toISOString()});
    t.note=t.note?`${t.note}\n${value}`:value;
    persistRingsState();
    return true;
  }

  function normalizeRingsState(state){
    if(!state||typeof state!=='object')return;
    if(Array.isArray(state.candidates))candidates=state.candidates;
    if(Array.isArray(state.habits))habits=state.habits;
    if(Array.isArray(state.tasks))tasks=state.tasks;
    workspaceOrder=state.workspaceOrder&&typeof state.workspaceOrder==='object'?state.workspaceOrder:{};
    reviewSchedule=normalizeReviewSchedule(state.reviewSchedule);
    if(Array.isArray(state.goals))goals=state.goals;
    if(Array.isArray(state.plans))plans=state.plans;
    if(Array.isArray(state.trash))recycleBin=state.trash;
    if(Array.isArray(state.directions))directions=state.directions;
    if(Array.isArray(state.tagCatalog))tagCatalog=state.tagCatalog;
    if(state.ganttContext&&typeof state.ganttContext==='object')ganttContext=state.ganttContext;
    if(state.navConfig?.sidebar&&state.navConfig?.top)navConfig=state.navConfig;

    const usedTaskIds=new Set();
    tasks=tasks.filter(Boolean).map((t,i)=>{
      const id=t.id||`t-migrated-${i+1}`;
      if(usedTaskIds.has(id))t.id=makeId('t');
      else t.id=id;
      usedTaskIds.add(t.id);
      if(t.goalId===undefined||t.goalId===null){
        const g=goals.find(x=>x.title===t.goal);
        if(g)t.goalId=g.id;
      }
      t.subtasks=Array.isArray(t.subtasks)?t.subtasks:[];
      t.materials=Array.isArray(t.materials)?t.materials:[];
      ensureTaskExecutionModel(t);
      return t;
    });

    const usedGoalIds=new Set();
    goals=goals.filter(Boolean).map((g,i)=>{
      const id=g.id||`g-migrated-${i+1}`;
      if(usedGoalIds.has(id))g.id=makeId('g');
      else g.id=id;
      usedGoalIds.add(g.id);
      g.stages=(Array.isArray(g.stages)?g.stages:[]).map((st,j)=>{
        if(typeof st==='string')return {id:`${g.id}-s${j+1}`,title:st,done:false};
        return {...st,id:st.id||`${g.id}-s${j+1}`,title:st.title||'',done:!!st.done};
      });
      return g;
    });

    const usedCandidateIds=new Set();
    candidates=candidates.filter(Boolean).map((c,i)=>{
      if(!c.id)c.id=`c-migrated-${i+1}`;
      if(usedCandidateIds.has(c.id))c.id=makeId('c');
      usedCandidateIds.add(c.id);
      c.category=candidateCategory(c.category);
      c.tags=Array.isArray(c.tags)?[...new Set(c.tags.filter(tag=>typeof tag==='string').map(tag=>tag.trim()).filter(Boolean))]:[];
      Object.assign(c,workspaceData.normalizeCandidateParts(c));
      return c;
    });

    const usedHabitIds=new Set();
    habits=habits.filter(Boolean).map((h,i)=>{
      if(!h.id)h.id=`h-migrated-${i+1}`;
      if(usedHabitIds.has(h.id))h.id=makeId('h');
      usedHabitIds.add(h.id);
      h.steps=Array.isArray(h.steps)?h.steps:[];
      h.history=Array.isArray(h.history)?h.history:[];
      return h;
    });

    const usedPlanIds=new Set();
    const executableIds=new Set(allExecutionTasks().map(task=>task.id));
    plans=plans.filter(Boolean).map((p,i)=>{
      if(!p.id)p.id=`p-migrated-${i+1}`;
      if(usedPlanIds.has(p.id))p.id=makeId(p.type==='event'?'e':'p');
      usedPlanIds.add(p.id);
      if(p.type==='task'&&p.taskId&&!executableIds.has(p.taskId))p.taskId='';
      return p;
    });

    candidateCount=candidates.length;
    if(!selectedCandidateId||!candidates.some(c=>c.id===selectedCandidateId))selectedCandidateId=candidates[0]?.id||'';
    if(!selectedGoalId||!goals.some(g=>g.id===selectedGoalId))selectedGoalId=goals[0]?.id||'';
    if(!selectedExecutionId||(!tasks.some(t=>t.id===selectedExecutionId)&&!habits.some(h=>h.id===selectedExecutionId)))selectedExecutionId=tasks[0]?.id||habits[0]?.id||'';
  }


  // v1.7.1: append-only business change ledger.
  // This is an audit/change log, not a claim of full event-sourced storage.
  const RINGS_EVENT_LOG_KEY='rings-event-log-v171';
  let ringsEventLog=[];
  let ringsEventBaseline=null;
  const RINGS_EVENT_COLLECTIONS={task:'tasks',plan:'plans',habit:'habits',goal:'goals',candidate:'candidates'};
  function ringsClone(value){return value==null?value:JSON.parse(JSON.stringify(value));}
  function ringsSnapshot(){
    const out={};
    // Collections are lexical bindings inside the app closure, not window properties.
    out.task=Object.fromEntries(allExecutionTasks().filter(x=>x&&x.id).map(x=>[String(x.id),ringsClone(x)]));
    out.plan=Object.fromEntries(plans.filter(x=>x&&x.id).map(x=>[String(x.id),ringsClone(x)]));
    out.habit=Object.fromEntries(habits.filter(x=>x&&x.id).map(x=>[String(x.id),ringsClone(x)]));
    out.goal=Object.fromEntries(goals.filter(x=>x&&x.id).map(x=>[String(x.id),ringsClone(x)]));
    out.candidate=Object.fromEntries(candidates.filter(x=>x&&x.id).map(x=>[String(x.id),ringsClone(x)]));
    return out;
  }
  function ringsEventLoad(){
    try{const raw=safeStorageGet(RINGS_EVENT_LOG_KEY);const parsed=raw?JSON.parse(raw):[];ringsEventLog=Array.isArray(parsed)?parsed:[];}
    catch(e){ringsEventLog=[];}
  }
  function ringsEventPersist(){
    if(ringsEventLog.length>1000)ringsEventLog=ringsEventLog.slice(-1000);
    safeStorageSet(RINGS_EVENT_LOG_KEY,JSON.stringify(ringsEventLog));
  }
  function ringsEventSummary(kind,obj){
    if(!obj)return null;
    const common={id:obj.id,title:obj.title||obj.name||obj.label||String(obj.id)};
    if(kind==='task')return {...common,status:obj.status||'not_started',priority:obj.priority||null,goalId:obj.goalId||null,actualStartAt:obj.actualStartAt||null,actualEndAt:obj.actualEndAt||null};
    if(kind==='plan')return {...common,taskId:obj.taskId||null,date:obj.date||null,start:obj.start??null,duration:obj.duration??null,done:!!obj.done,status:obj.status||null,type:obj.type||null};
    if(kind==='habit')return {...common,status:obj.status||null,frequency:obj.frequency||null,target:obj.target??null,unit:obj.unit||null};
    if(kind==='goal')return {...common,status:obj.status||null,stages:(obj.stages||[]).map((x,i)=>({id:x.id||String(i),title:typeof x==='string'?x:x.title,done:typeof x==='object'?!!x.done:false}))};
    if(kind==='candidate')return {...common,status:obj.status||null,type:obj.type||obj.category||null};
    return common;
  }
  function ringsChangedFields(before,after){
    const keys=new Set([...Object.keys(before||{}),...Object.keys(after||{})]);
    return [...keys].filter(k=>JSON.stringify(before?.[k])!==JSON.stringify(after?.[k]));
  }
  function ringsEventPush(kind,id,action,before,after,extra={}){
    const obj=after||before||{};
    ringsEventLog.push({
      id:makeId('evt'),entity:kind,entityId:String(id),action,
      occurredAt:new Date().toISOString(),title:obj.title||obj.name||obj.label||String(id),
      before:ringsEventSummary(kind,before),after:ringsEventSummary(kind,after),...extra
    });
  }
  function ringsRecordDomainChanges(){
    const next=ringsSnapshot();
    if(!ringsEventBaseline){ringsEventBaseline=next;return;}
    Object.keys(next).forEach(kind=>{
      const prevMap=ringsEventBaseline[kind]||{},nextMap=next[kind]||{};
      const ids=new Set([...Object.keys(prevMap),...Object.keys(nextMap)]);
      ids.forEach(id=>{
        const before=prevMap[id]||null,after=nextMap[id]||null;
        if(!before&&after){ringsEventPush(kind,id,kind+'.created',null,after);return;}
        if(before&&!after){ringsEventPush(kind,id,kind+'.deleted',before,null);return;}
        if(!before||!after||JSON.stringify(before)===JSON.stringify(after))return;
        if(kind==='task'&&before.status!==after.status){
          ringsEventPush(kind,id,'task.status_changed',before,after,{fromStatus:before.status||'not_started',toStatus:after.status||'not_started'});
        }else if(kind==='plan'&&!!before.done!==!!after.done){
          ringsEventPush(kind,id,'plan.completion_changed',before,after,{completed:!!after.done});
        }else if(kind==='goal'&&JSON.stringify(before.stages||[])!==JSON.stringify(after.stages||[])){
          const b=before.stages||[],a=after.stages||[];
          ringsEventPush(kind,id,'goal.stages_changed',before,after,{
            beforeDone:b.filter(x=>typeof x==='object'?x.done: false).length,
            afterDone:a.filter(x=>typeof x==='object'?x.done: false).length,
            beforeTotal:b.length,afterTotal:a.length
          });
        }else{
          ringsEventPush(kind,id,kind+'.updated',before,after,{changedFields:ringsChangedFields(before,after)});
        }
        if(kind==='task'){
          const oldSessions=Array.isArray(before.executionSessions)?before.executionSessions:[];
          const newSessions=Array.isArray(after.executionSessions)?after.executionSessions:[];
          const oldSessionIds=new Set(oldSessions.map(x=>x.id).filter(Boolean));
          newSessions.filter(x=>x.id&&!oldSessionIds.has(x.id)).forEach(session=>{
            ringsEventPush('task',id,'task.session_added',before,after,{session:{id:session.id,startedAt:session.startedAt||null,endedAt:session.endedAt||null,actualDurationMin:session.actualDurationMin??null,timeAccuracy:session.timeAccuracy||'unknown'}});
          });
        }
        if(kind==='habit'){
          const oldHistory=Array.isArray(before.history)?before.history:[];
          const newHistory=Array.isArray(after.history)?after.history:[];
          const oldByKey=new Map(oldHistory.map(x=>[x.id||`${x.date}|${x.value}|${x.unit||''}`,x]));
          newHistory.forEach(entry=>{
            const key=entry.id||`${entry.date}|${entry.value}|${entry.unit||''}`;
            const oldEntry=oldByKey.get(key);
            if(!oldEntry)ringsEventPush('habit',id,'habit.entry_added',before,after,{entry:ringsClone(entry),entryDate:entry.date||null});
            else if(JSON.stringify(oldEntry)!==JSON.stringify(entry))ringsEventPush('habit',id,'habit.entry_updated',before,after,{entry:ringsClone(entry),previousEntry:ringsClone(oldEntry),entryDate:entry.date||null});
          });
        }
      });
    });
    ringsEventBaseline=next;
    ringsEventPersist();
  }
  function ringsEventsInRange(r,startKey='occurredAt'){
    return ringsEventLog.filter(e=>e[startKey]&&reviewV17InRange(e[startKey],r));
  }

  function persistRingsState(){
    tasks.forEach(taskSubtasks);
    if(reloadingImportedWorkspace)return;
    syncTagCatalog();
    ringsRecordDomainChanges();
    const payload={
      version:'1.7.1',
      tasks,habits,candidates,goals,plans,navConfig,trash:recycleBin,directions,ganttContext,tagCatalog,workspaceOrder,reviewSchedule
    };
    safeStorageSet(RINGS_DATA_KEY,JSON.stringify(payload));
    renderPinnedItems();
    renderReviewNavCount();
  }

  function loadRingsState(){
    try{
      const saved=safeStorageGet(RINGS_DATA_KEY)||safeStorageGet('rings-data-v16')||safeStorageGet('rings-data-v14')||safeStorageGet('rings-data-v15');
      if(saved){
        const parsed=JSON.parse(saved);
        normalizeRingsState(parsed);
        dataHydrated=true;
      }
    }catch(e){
      dataHydrated=false;
    }
  }

  function showToast(message){
    ringsStorage.toast(message,text=>{
      const el=$('#toast');el.textContent=text;el.classList.add('show');
      clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400);
    });
  }
  function updateWorkspaceSummary(){
    const now=new Date();
    const today=toISO(now);
    const start=toISO(weekStart(now));
    const end=toISO(addDays(weekStart(now),6));
    const scheduled=new Map();
    for(const plan of plans){
      if(plan.type==='task'&&plan.date===today&&!plan.done&&!['cancelled','abandoned','archived'].includes(plan.status)){
        scheduled.set(plan.taskId,Math.min(scheduled.get(plan.taskId)??Infinity,plan.start));
      }
    }
    const priority={high:0,medium:1,low:2};
    const rank=task=>taskStatus(task)==='in_progress'?0:scheduled.has(task.id)?1:2;
    const focus=tasks.filter(task=>['in_progress','not_started'].includes(taskStatus(task)))
      .sort((a,b)=>rank(a)-rank(b)||(scheduled.get(a.id)??1440)-(scheduled.get(b.id)??1440)||
        (priority[a.priority]??1)-(priority[b.priority]??1))[0];
    const weekGoal=goals.filter(goal=>!['已完成','已暂停','已归档','已取消','草稿'].includes(goal.status)&&
      typeof goal.dueDate==='string'&&goal.dueDate>=start&&goal.dueDate<=end)
      .sort((a,b)=>a.dueDate.localeCompare(b.dueDate))[0];
    const currentHabits=habits.filter(habit=>!['archived','paused'].includes(habit.status)&&
      (habit.frequency!=='工作日'||(now.getDay()>0&&now.getDay()<6)));
    const finishedHabits=currentHabits.filter(habit=>{
      const periodStart=habit.frequency==='每周'?start:today;
      const latest=(habit.history||[]).filter(entry=>entry.date>=periodStart&&entry.date<=today)
        .sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
      return Number(habit.target)>0&&Number(latest?.value)>=Number(habit.target);
    }).length;
    updateSummary({
      isToday: today === toISO(selectedDate),
      focus: focus?.title || '暂无待办任务',
      focusStatus: focus ? TASK_STATUS_LABELS[taskStatus(focus)] : '',
      goal: weekGoal?.title || '本周暂无到期目标',
      habits: currentHabits.length ? `${finishedHabits} / ${currentHabits.length} 项已完成` : '暂无当前周期的习惯',
    });
  }
  function updateStats(){
    const date=toISO(selectedDate);
    const dayPlans=plansOnDay(date);
    const work=dayPlans.filter(({plan})=>plan.type==='task');
    const done=work.filter(({plan})=>plan.done).length;
    const mins=work.reduce((total,{start,end})=>total+end-start,0);
    const unscheduledTasks=allExecutionTasks().filter(task=>canScheduleTask(task)&&scheduleScopeForTask(task)==='unscheduled'&&!activeExecutionSession(task));
    updateSummary({
      planned: dayPlans.length,
      done,
      hours: (mins / 60).toFixed(1),
      unscheduled: unscheduledTasks.length,
      dateLabel: `${fmtDate(selectedDate)} · ${weekday(selectedDate)}`,
    });
    const candidateCount=$('#candidateNavCount');
    if(candidateCount)candidateCount.textContent=String(candidates.filter(c=>c.status!=='已归档').length);
    updateWorkspaceSummary();
  }
  function updateDateLabel(){
    let label='';
    if(currentView==='day') label=dateLabel(selectedDate);
    if(currentView==='week'){
      const start=weekStart(selectedDate), end=addDays(start,6);
      label=`${start.getMonth()+1}.${start.getDate()} — ${end.getMonth()+1}.${end.getDate()}`;
    }
    if(currentView==='month') label=`${selectedDate.getFullYear()}年${selectedDate.getMonth()+1}月`;
    if(currentView==='year') label=`${selectedDate.getFullYear()}年`;
    $('#dateLabel').textContent=label;
  }
  function weekStart(d){
    const x=new Date(d); const day=(x.getDay()+7-appPreferences.weekStart)%7; x.setDate(x.getDate()-day); x.setHours(0,0,0,0); return x;
  }
  const dayPixels=minute=>minute*HOUR_HEIGHT/60;
  function planRangeOnDay(plan,date){
    const offset=(Date.parse(plan.date+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/60_000;
    const start=offset+Number(plan.start);
    return {start,end:start+Number(plan.duration)};
  }
  function hasScheduleCollision(date,start,duration,excludeId){
    return plans.some(plan=>{
      if(plan.id===excludeId||['cancelled','abandoned','archived'].includes(plan.status))return false;
      const range=planRangeOnDay(plan,date);
      return start<range.end&&start+duration>range.start;
    });
  }
  function actualDayItems(date){
    const startOfDay=fromISO(date),endOfDay=addDays(startOfDay,1),now=Date.now();
    const limit=endOfDay-startOfDay;
    return allExecutionTasks().flatMap(task=>(task.executionSessions||[]).flatMap(session=>{
      if(session.source!=='quick_dispatch'||session.timeAccuracy==='unknown')return [];
      const start=Date.parse(session.startedAt)-startOfDay;
      const running=!session.endedAt&&!session.closedAt;
      const end=(running?now:Date.parse(session.endedAt||session.closedAt))-startOfDay;
      if(!Number.isFinite(start)||!Number.isFinite(end)||start>=limit||end<0||end<start||(end===0&&start<0))return [];
      return [{task,session,start:Math.max(0,start)/60000,end:Math.min(limit,end)/60000,
        running,continues:start<0||end>limit}];
    }));
  }
  function actualDayItemHeight(item){
    return item.running?24:dayPixels(item.end-item.start);
  }
  function renderActualDayItem(item,index,columns){
    const {task,session,start,end,running,continues}=item;
    const startText=minutesText(Math.floor(start)),endText=minutesText(Math.floor(end));
    const label=running?`${startText} 开始 · 执行中`:`${startText}–${endText}${continues?' · 跨日':''}`;
    const title=executionTitle(task);
    const height=actualDayItemHeight(item);
    const short=!running&&height<20;
    const duration=end-start;
    const elapsed=duration<1?`${Math.round(duration*60)} 秒`:formatDurationMinutes(duration);
    const tooltip=`${title} · ${label}${running?'':' · '+elapsed}`;
    return `<button type="button" class="timeline-event quick-actual is-compact${short?' is-short':''}" data-quick-show="${escapeHTML(task.id)}"
      data-parallel="${Boolean(session.parallel)}" data-running="${running}"
      style="top:${dayPixels(start)}px;height:${height}px;left:calc(${index*100/columns}% + 5px);right:calc(${(columns-index-1)*100/columns}% + 5px)"
      title="${escapeHTML(tooltip)}" aria-label="${escapeHTML(tooltip)}"><span class="quick-actual-label"><span class="event-time">${label}</span><strong class="event-title">${escapeHTML(title)}</strong></span></button>`;
  }
  function dayEventHTML(item,index,columns){
    if(item.session)return renderActualDayItem(item,index,columns);
    const {plan,start,end,continues}=item;
    const cls=plan.type==='event'?'event':plan.type==='habit'?'habit':plan.done?'done':'';
    const label=plan.type==='event'&&plan.endPending
      ? `${minutesText(start)} · 结束待补`
      : `${minutesText(start)}–${minutesText(end)}${continues?' · 跨日':''}`;
    const height=Math.max(28,dayPixels(end-start)-2);
    const left=index*100/columns;
    const right=(columns-index-1)*100/columns;
    return `<div class="timeline-event ${cls}${height<58?' is-compact':''}" data-plan="${plan.id}"
      style="top:${dayPixels(start)}px;height:${height}px;left:calc(${left}% + 5px);right:calc(${right}% + 5px)"
      title="${escapeHTML(label+' '+plan.title)}">
      <div class="event-time">${label}</div>
      <div class="event-title">${escapeHTML(plan.title)}${plan.done?' · 已完成':''}</div>
      <div class="event-meta">${plan.type==='event'&&plan.endPending?'点击补充实际结束时间':escapeHTML(plan.meta||'')}</div>
    </div>`;
  }
  function plansOnDay(date){
    return plans.flatMap(plan=>{
      if(plan.status==='cancelled')return [];
      const {start,end}=planRangeOnDay(plan,date);
      if(!(end>0&&start<DAY_MINUTES&&end>start))return [];
      return [{plan,start:Math.max(0,start),end:Math.min(DAY_MINUTES,end),continues:start<0||end>DAY_MINUTES}];
    });
  }
  function dayEvents(date){
    const items=plansOnDay(date).concat(actualDayItems(date)).sort((a,b)=>a.start-b.start||a.end-b.end);
    const groups=[];
    let group;
    for(const item of items){
      const top=dayPixels(item.start);
      if(!group||top>=group.end){group={end:0,lanes:[],items:[]};groups.push(group);}
      const height=item.session?actualDayItemHeight(item):0;
      const labelSpace=item.session&&!item.running&&height<20?19:0;
      const bottom=top+Math.max(item.session?height+labelSpace:28,dayPixels(item.end-item.start)-(item.session?0:2));
      let lane=group.lanes.findIndex(end=>end<=top);
      if(lane<0)lane=group.lanes.length;
      group.lanes[lane]=bottom;
      group.end=Math.max(group.end,bottom);
      group.items.push({item,lane});
    }
    return groups.map(({items,lanes})=>items.map(({item,lane})=>dayEventHTML(item,lane,lanes.length)).join('')).join('');
  }
  function updateDayNow(now=new Date()){
    const today=toISO(selectedDate)===toISO(now);
    const line=$('#timelineTrack .now-line');
    $('#jumpToNow').hidden=!today;
    if(!line)return;
    line.hidden=!today;
    if(today){
      const minute=now.getHours()*60+now.getMinutes();
      line.style.top=dayPixels(minute)+'px';
      line.querySelector('.now-label').textContent=minutesText(minute);
    }
  }
  function jumpDayAxis(minute){
    const track=$('#timelineTrack');
    const scroll=$('.schedule-panel .timeline-body');
    if(!track||!scroll)return;
    if(minute===0){scroll.scrollTop=0;return;}
    const trackTop=track.getBoundingClientRect().top-scroll.getBoundingClientRect().top+scroll.scrollTop;
    scroll.scrollTop=Math.max(0,trackTop+dayPixels(minute)-scroll.clientHeight*.3);
  }
  function focusDayTime(){
    const now=new Date();
    jumpDayAxis(toISO(now)===toISO(selectedDate)?now.getHours()*60+now.getMinutes():8*60);
  }
  function renderDay(){
    const date=toISO(selectedDate);
    const previous=$('#timelineTrack');
    const scroll=$('.schedule-panel .timeline-body');
    const sameDay=previous?.dataset.date===date;
    const previousMinute=sameDay?scroll.scrollTop/(Number(previous.dataset.hour)||HOUR_HEIGHT)*60:null;
    const labels=Array.from({length:25},(_,hour)=>`<span class="time-label" style="top:${hour*HOUR_HEIGHT}px">${pad(hour)}:00</span>`).join('');
    $('#scheduleCanvas').innerHTML=`<div class="day-canvas" style="--day-height:${dayPixels(DAY_MINUTES)}px;--day-hour:${HOUR_HEIGHT}px;--day-slot:${dayPixels(DAY_SLOT_MINUTES)}px">
      <div class="time-rail">${labels}</div>
      <div class="timeline-track" id="timelineTrack" data-date="${date}" data-hour="${HOUR_HEIGHT}">
        <div class="day-slot-guide" hidden><span></span></div>
        <div class="now-line" hidden><span class="now-label"></span></div>
        ${dayEvents(date)}
      </div>
    </div>`;
    updateDayNow();
    $('#quickActualLegend').hidden=!$('.quick-actual',$('#scheduleCanvas'));
    $('#timelineHint').textContent='全天 00:00–24:00 · 每格 15 分钟 · 点击或拖入任务';
    bindTimelineEvents();
    if(sameDay)scroll.scrollTop=dayPixels(previousMinute);
    else requestAnimationFrame(focusDayTime);
  }
  function renderWeek(){
    const start=weekStart(selectedDate);
    const days=Array.from({length:7},(_,i)=>addDays(start,i));
    const cols=days.map(d=>{
      const iso=toISO(d), items=plans.filter(p=>p.date===iso&&p.status!=='cancelled').sort((a,b)=>a.start-b.start);
      const cards=items.map(p=>`<div class="week-event ${p.type==='event'?'event':p.type==='habit'?'habit':''}" data-plan="${p.id}"><small>${p.type==='event'&&p.endPending?`${minutesText(p.start)} · 结束待补`:`${minutesText(p.start)} · ${p.duration}分钟`}</small>${escapeHTML(p.title)}</div>`).join('');
      return `<div class="week-day ${iso===toISO(new Date())?'today':''}" data-drop-date="${iso}">
        <div class="week-day-head"><div class="week-day-name">${weekday(d).replace('星期','周')}</div><div class="week-day-num">${d.getDate()}</div></div>
        ${cards || '<div class="week-drop-note">拖放任务至此</div>'}
      </div>`;
    }).join('');
    $('#scheduleCanvas').innerHTML=`<div class="week-grid-wrap"><div class="week-grid">${cols}</div></div>`;
    $('#timelineHint').textContent='周视图 · 拖动任务到某一天，可先安排到 09:00，再调整具体时间';
    bindWeekDrop();
    bindPlanClicks();
  }
  function renderMonth(){
    const year=selectedDate.getFullYear(), month=selectedDate.getMonth();
    const start=weekStart(new Date(year,month,1));
    const names=Array.from({length:7},(_,index)=>weekday(addDays(start,index)).replace('星期','周'));
    let html=names.map(n=>`<div class="month-weekday">${n}</div>`).join('');
    for(let i=0;i<42;i++){
      const d=addDays(start,i), iso=toISO(d), items=plans.filter(p=>p.date===iso&&p.status!=='cancelled').sort((a,b)=>a.start-b.start);
      const chips=items.slice(0,2).map(p=>`<span class="month-chip ${p.type==='event'?'event':p.type==='habit'?'habit':''}" data-plan="${p.id}">${minutesText(p.start)} ${escapeHTML(p.title)}</span>`).join('');
      const more=items.length>2?`<span style="font-size:var(--text-caption);color:#9aa49c">+${items.length-2} 项</span>`:'';
      html+=`<div class="month-cell ${d.getMonth()!==month?'muted':''} ${iso===toISO(selectedDate)?'selected':''}" data-drop-date="${iso}">
        <div class="month-day-number">${d.getDate()}</div>${chips}${more}
      </div>`;
    }
    $('#scheduleCanvas').innerHTML=`<div class="month-grid">${html}</div>`;
    $('#timelineHint').textContent='月视图 · 查看任务分布与关键日期，拖放任务到日期可创建日计划';
    bindMonthDrop();
    bindPlanClicks();
  }
  function renderYear(){
    const year=selectedDate.getFullYear();
    const quarters=[
      {name:'第一季度',period:'01 — 03 月',progress:72,items:[['完成 RINGS 产品定义','产品方向与能力拆分'],['建立个人知识体系','持续积累'] ]},
      {name:'第二季度',period:'04 — 06 月',progress:42,items:[['推进核心功能开发','捕捉 · 规划 · 执行'],['完善任务调度能力','日 / 周 / 月计划']]},
      {name:'第三季度',period:'07 — 09 月',progress:18,items:[['形成稳定工作流','复盘与迭代'],['长期成长计划','阶段性里程碑']]},
      {name:'第四季度',period:'10 — 12 月',progress:12,items:[['RINGS 首版原型评审','当前阶段'],['年度回顾与下一年规划','年末复盘']]}
    ];
    $('#scheduleCanvas').innerHTML=`<div class="year-grid">${quarters.map(q=>`<div class="quarter-card">
      <div class="quarter-top"><div class="quarter-title">${q.name}</div><div class="quarter-caption">${year} · ${q.period}</div></div>
      <div class="quarter-line"><span style="width:${q.progress}%"></span></div>
      ${q.items.map((it,i)=>`<div class="milestone"><i class="milestone-dot"></i><div><strong>${it[0]}</strong><small>${it[1]}</small></div></div>`).join('')}
    </div>`).join('')}</div>`;
    $('#timelineHint').textContent='年度视图 · 以 Direction、Goal、Stage 和里程碑为主，不进行小时级排程';
  }
  function scheduleScopeForTask(task){
    if(taskDisplayState(task)==='interrupted')return 'interrupted';
    return latestTaskPlan(task)?'scheduled':'unscheduled';
  }
  function canScheduleTask(task){
    const parent=parentOfSubtask(task);
    const states=['not_started','in_progress','blocked'];
    return states.includes(taskStatus(task))&&(!parent||states.includes(taskStatus(parent)));
  }
  function openSchedulePool(scope,query,id){
    showModulePage('home');
    $('#scheduleTaskScope').value=scope;
    $('#poolSearch').value=query;
    activeFilter='all';
    $('#priorityFilter').textContent='全部优先级⌄';
    renderPool();
    $$('[data-task], [data-pool-habit]',$('#poolList')).find(card=>(card.dataset.task||card.dataset.poolHabit)===id)?.focus();
  }
  function openTaskOnSchedule(task){
    if(activeExecutionSession(task)){showQuickSchedule(task);return;}
    if(!canScheduleTask(task)){showToast('此任务当前不可调度。');return;}
    openSchedulePool(scheduleScopeForTask(task),executionTitle(task),task.id);
  }
  function renderPool(){
    const scope=$('#scheduleTaskScope').value;
    const query=$('#poolSearch').value.trim().toLowerCase();
    const list=$('#poolList');
    renderQuickRunning();
    v16RenderRecoveryBanner();
    $('#priorityFilter').hidden=scope==='habits';
    $('#schedulePoolHint').hidden=scope!=='unscheduled';
    if(scope==='habits'){
      const rows=habits.filter(habit=>habit.status!=='archived'&&habit.title.toLowerCase().includes(query));
      list.innerHTML=rows.map(habit=>`<article class="task-card" data-pool-habit="${escapeHTML(habit.id)}" tabindex="0">
        <div class="task-top"><div class="task-name">${escapeHTML(habit.title)}</div></div>
        <div class="task-meta"><span>${escapeHTML(habit.frequency||'每天')}</span><span>${habit.actual||0} / ${habit.target} ${escapeHTML(habit.unit)}</span></div>
        <div class="task-bottom"><button class="arrange-button" data-record-habit="${escapeHTML(habit.id)}">记录实际量</button></div>
      </article>`).join('')||'<div class="empty-pool">当前没有符合条件的习惯。</div>';
      $('#poolCount').textContent=String(rows.length).padStart(2,'0');
      return;
    }
    const filtered=allExecutionTasks().filter(task=>{
      const parent=parentOfSubtask(task);
      const match=`${executionTitle(task)} ${parent?.goal||task.goal||''}`.toLowerCase().includes(query);
      const priority=activeFilter==='all'||(task.priority||parent?.priority)===activeFilter;
      return match&&priority&&canScheduleTask(task)&&!activeExecutionSession(task)&&scheduleScopeForTask(task)===scope;
    });
    const running=quickRunningTasks().length>0;
    list.innerHTML=filtered.length?filtered.map(task=>{
      const parent=parentOfSubtask(task),plan=latestTaskPlan(task);
      const id=escapeHTML(task.id),title=escapeHTML(executionTitle(task));
      const priority=task.priority||parent?.priority||'medium';
      return `<article class="task-card" draggable="${!plan}" data-task="${id}" tabindex="0" aria-label="${title}">
        <div class="task-top">${plan?'':'<span class="drag-grip">⠿</span>'}<div class="task-name">${title}</div><span class="priority ${priority}">${priority==='high'?'高':priority==='medium'?'中':'低'}</span><button type="button" class="task-edit-button" data-edit-task="${id}">${parent?'查看':'编辑'}</button></div>
        <div class="task-meta"><span>${task.kind==='habit'?'习惯':parent?'子任务':'普通任务'}</span><span>${task.estimate||parent?.estimate||45} 分钟</span><span>${plan?'已安排 '+escapeHTML(plan.date)+' '+minutesText(plan.start):'截止 '+escapeHTML(task.deadline||'未设置')}</span></div>
        ${task.subtasks?.length?`<div class="task-subtask-preview">${task.subtasks.slice(0,3).map((item,index)=>`<span>${index+1}. ${escapeHTML(item.title)}</span>`).join('')}${task.subtasks.length>3?`<span>+${task.subtasks.length-3} 项</span>`:''}</div>`:''}
        <div class="task-bottom"><span class="task-goal">${escapeHTML(parent?.goal||task.goal||'')}</span><div class="quick-pool-actions">
          <button type="button" class="arrange-button" data-arrange="${id}">${plan?'调整安排':'安排时间'}</button>
          ${parent?'':`<button type="button" class="arrange-button" data-pool-focus="${id}">专注</button>`}
          <button type="button" class="primary-button" data-quick-start="${id}">${scope==='interrupted'?'继续':running?'并行开始':'立即开始'}</button>
        </div></div>
      </article>`;
    }).join(''):'<div class="empty-pool">当前没有符合条件的调度任务。</div>';
    $('#poolCount').textContent=String(filtered.length).padStart(2,'0');
    $$('[data-task]',list).forEach(card=>{
      card.addEventListener('dragstart',event=>{
        draggedTaskId=card.dataset.task;
        card.classList.add('dragging');
        event.dataTransfer.effectAllowed='move';
        event.dataTransfer.setData('text/plain',draggedTaskId);
      });
      card.addEventListener('dragend',()=>{card.classList.remove('dragging');draggedTaskId=null;$$('.drag-over').forEach(item=>item.classList.remove('drag-over'));});
      card.addEventListener('keydown',event=>{
        if(event.key==='Enter'&&event.target===card)openPoolPlan(card.dataset.task);
      });
    });
  }
  function openPoolPlan(id){
    const task=executionTask(id);
    if(task)openPlanModal(id,{},latestTaskPlan(task)?.id||null);
  }
  function recordScheduledHabit(id){
    const habit=habits.find(item=>item.id===id&&item.status!=='archived');
    if(!habit)return;
    const value=prompt(`记录「${habit.title}」实际完成量（${habit.unit}）`,String(habit.actual||0));
    if(value===null||!Number.isFinite(Number(value)))return;
    habit.actual=Number(value);
    habit.history=habit.history||[];
    habit.history.push({date:toISO(new Date()),value:habit.actual});
    renderAll();
    showToast('习惯实际完成量已记录。');
  }
  function daySlotAtPointer(event,track){
    const offset=event.clientY-track.getBoundingClientRect().top;
    const minute=offset/HOUR_HEIGHT*60;
    return Math.max(0,Math.min(DAY_MINUTES-DAY_SLOT_MINUTES,Math.floor(minute/DAY_SLOT_MINUTES)*DAY_SLOT_MINUTES));
  }
  function arrangeDaySlot(minute){
    const date=toISO(selectedDate);
    const time=minutesText(minute);
    const choices=allExecutionTasks().filter(canScheduleTask);
    const first=choices.find(task=>!taskIsScheduled(task))||choices[0];
    if(first){openPlanModal(first.id,{date,time,taskChoices:choices});return;}
    openCreate('task',false);
    selectedPlanMode='date';
    updatePlanModeOptions();
    $('#createPlanDate').value=date;
    $('#createPlanTime').value=time;
  }
  function bindTimelineEvents(){
    const track=$('#timelineTrack');
    if(!track)return;
    const guide=track.querySelector('.day-slot-guide');
    function preview(event){
      const minute=daySlotAtPointer(event,track);
      guide.style.top=dayPixels(minute)+'px';
      guide.style.height=dayPixels(DAY_SLOT_MINUTES)+'px';
      guide.classList.toggle('is-first',minute===0);
      guide.firstElementChild.textContent='安排到 '+minutesText(minute)+'–'+minutesText(minute+DAY_SLOT_MINUTES);
      guide.hidden=false;
    }
    track.addEventListener('pointermove',event=>{
      if(event.target.closest('.timeline-event'))guide.hidden=true;
      else preview(event);
    });
    track.addEventListener('pointerleave',()=>{guide.hidden=true;});
    track.addEventListener('click',event=>{
      if(!event.target.closest('.timeline-event'))arrangeDaySlot(daySlotAtPointer(event,track));
    });
    track.addEventListener('dragover',event=>{
      event.preventDefault();event.dataTransfer.dropEffect='move';preview(event);
    });
    track.addEventListener('dragleave',event=>{if(!track.contains(event.relatedTarget))guide.hidden=true;});
    track.addEventListener('drop',event=>{
      event.preventDefault();guide.hidden=true;
      const id=event.dataTransfer.getData('text/plain')||draggedTaskId;
      if(id)createPlanFromTask(id,track.dataset.date,daySlotAtPointer(event,track));
    });
    bindPlanClicks();
  }
  function bindWeekDrop(){
    $$('.week-day[data-drop-date]').forEach(cell=>{
      cell.addEventListener('dragover',e=>{e.preventDefault();cell.classList.add('drag-over');});
      cell.addEventListener('dragleave',()=>cell.classList.remove('drag-over'));
      cell.addEventListener('drop',e=>{e.preventDefault();cell.classList.remove('drag-over');const id=e.dataTransfer.getData('text/plain')||draggedTaskId;if(id)createPlanFromTask(id,cell.dataset.dropDate,9*60);});
    });
  }
  function bindMonthDrop(){
    $$('.month-cell[data-drop-date]').forEach(cell=>{
      cell.addEventListener('dragover',e=>{e.preventDefault();cell.classList.add('selected');});
      cell.addEventListener('dragleave',()=>cell.classList.toggle('selected',cell.dataset.dropDate===toISO(selectedDate)));
      cell.addEventListener('drop',e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain')||draggedTaskId;if(id)createPlanFromTask(id,cell.dataset.dropDate,9*60);});
      cell.addEventListener('click',()=>{selectedDate=fromISO(cell.dataset.dropDate);renderAll();});
    });
  }
  let pendingTimelineClick;
  function editTimelineRecord(id){
    const item=plans.find(plan=>plan.id===id);
    if(!item)return;
    if(item.type==='event')openEventEndModal(item.id);
    else if(item.type==='habit'){
      const matches=habits.filter(habit=>habit.title===item.title);
      openHabitEditor(item.habitId||item.taskId||(matches.length===1?matches[0].id:null));
    }
    else if(item.type==='task'){
      const task=executionTask(item.taskId);
      if(task?.parentTaskId)openPlanModal(task.id,{},item.id);
      else openTaskEditModal(item.taskId);
    }
  }

  function bindPlanClicks(){
    $$('[data-plan]',$('#scheduleCanvas')).forEach(card=>{
      card.title='双击编辑';
      card.addEventListener('click',event=>{
        const item=plans.find(plan=>plan.id===card.dataset.plan);
        if(!item)return;
        if(item.type==='event'){openEventEndModal(item.id);return;}
        clearTimeout(pendingTimelineClick);
        if(event.detail>1)return;
        const show=()=>{
          if(!card.isConnected||!card.closest('.content')?.getClientRects().length)return;
          const task=item.type==='task'?executionTask(item.taskId):null;
          if(task?.parentTaskId){if(taskStatus(task)==='completed')showExecutionTask(task);else requestQuickStart(task.id);return;}
          if(task){openFocus(item.taskId,item.id);return;}
          showToast(item.done?'这是已完成的计划记录。':`${item.title} · ${minutesText(item.start)} 开始`);
        };
        if(event.detail===0)show();
        else pendingTimelineClick=setTimeout(show,520);
      });
      card.addEventListener('dblclick',event=>{
        event.stopPropagation();
        clearTimeout(pendingTimelineClick);
        editTimelineRecord(card.dataset.plan);
      });
    });
  }
  function createPlanFromTask(id,date,start){
    const task=executionTask(id);
    if(!task||!canScheduleTask(task)||latestTaskPlan(task))return;
    const parent=parentOfSubtask(task);
    const duration=task.estimate||parent?.estimate||45;
    const collision=hasScheduleCollision(date,start,duration);
    if(collision && !confirm('这个时间段已有安排。仍然保留重叠排期吗？'))return;
    plans.push({id:makeId('p'),taskId:id,title:executionTitle(task),date,start,duration,type:'task',done:!!task.done,meta:parent?.goal||task.goal});
    if(currentView==='day'&&date!==toISO(selectedDate))selectedDate=fromISO(date);
    renderAll();renderExecutionPage();showToast(`已将「${task.title}」安排到 ${date} ${minutesText(start)}。`);
  }
  function renderAll(){
    persistRingsState();
    updateDateLabel();
    $('#dayToolbar').hidden=currentView!=='day';
    $('#quickActualLegend').hidden=true;
    if(currentView==='day')renderDay();
    if(currentView==='week')renderWeek();
    if(currentView==='month')renderMonth();
    if(currentView==='year')renderYear();
    renderPool();updateStats();
    $$('.view-switch button').forEach(button=>{
      const active=button.dataset.view===currentView;
      button.classList.toggle('active',active);
      button.setAttribute('aria-selected',String(active));
      button.tabIndex=active?0:-1;
    });
    $('#scheduleCanvas').setAttribute('aria-labelledby','schedule-'+currentView+'-tab');
  }
  function changePeriod(direction){
    if(currentView==='day')selectedDate=addDays(selectedDate,direction);
    if(currentView==='week')selectedDate=addDays(selectedDate,direction*7);
    if(currentView==='month')selectedDate=new Date(selectedDate.getFullYear(),selectedDate.getMonth()+direction,1);
    if(currentView==='year')selectedDate=new Date(selectedDate.getFullYear()+direction,selectedDate.getMonth(),1);
    renderAll();
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function resetCandidateCapture(category='memo'){
    selectedCandidateCategory=candidateCategory(category);
    captureTagPicker.reset();
    $('#candidateContextNote').value='';
    $('#candidateCaptureSource').value='';
    captureMaterialsEditor.reset();
    updateCandidateCategoryOptions();
  }
  function updateCandidateCategoryOptions(){
    $$('[data-candidate-category]').forEach(button=>{
      const active=button.dataset.candidateCategory===selectedCandidateCategory;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
  }
  const tagPickers=new Set();
  const defaultTagNames=['RINGS','产品设计','开发','AI','学习','生活'];
  const tagPalette=['蓝色','紫色','绿色','琥珀色','玫瑰色'];
  function tagName(value){
    return typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/g,' '):'';
  }
  function tagKey(value){return tagName(value).toLowerCase();}
  function lookupTag(name){const key=tagKey(name);return tagCatalog?.find(item=>tagKey(item.name)===key);}
  function workspaceTagRecords(){
    const records=[];
    function add(type,record){
      if(!record||typeof record!=='object')return;
      records.push({type,record});
      for(const item of Array.isArray(record.stages)?record.stages:[])add(type==='回收站'?type:'阶段',item);
      for(const item of Array.isArray(record.subtasks)?record.subtasks:[])add(type==='回收站'?type:'子任务',item);
    }
    for(const [type,items] of [['候选事项',candidates],['目标',goals],['任务',tasks],['习惯',habits],['日历事件',plans.filter(plan=>plan.type==='event')]]){
      for(const item of items)add(type,item);
    }
    for(const entry of recycleBin){
      add('回收站',entry.record);
      for(const plan of entry.linkedPlans||[])if(plan.type==='event')add('回收站',plan);
    }
    return records;
  }
  function uniqueTags(items){
    const names=new Map();
    for(const item of Array.isArray(items)?items:[]){
      const name=lookupTag(item)?.name||tagName(item);
      const key=tagKey(name);
      if(key&&!names.has(key))names.set(key,name);
    }
    return Array.from(names.values());
  }
  function registerTag(name){
    const entry={id:makeId('tag'),name};
    tagCatalog.push(entry);
    return entry;
  }
  function quickTagNames(){
    const usage=new Map();
    for(const {record} of workspaceTagRecords()){
      const keys=new Set(Array.isArray(record.tags)?record.tags.map(tagKey):[]);
      for(const key of keys){
        if(!key)continue;
        usage.set(key,(usage.get(key)||0)+1);
      }
    }
    return (tagCatalog||[]).map(item=>item.name)
      .sort((a,b)=>(usage.get(tagKey(b))||0)-(usage.get(tagKey(a))||0)).slice(0,6);
  }
  function syncTagCatalog(){
    if(!tagCatalog)tagCatalog=defaultTagNames.map(name=>({id:makeId('tag'),name}));
    const byName=new Map(),ids=new Set();
    tagCatalog=tagCatalog.flatMap(item=>{
      const name=tagName(item?.name),key=tagKey(name);
      if(!name||byName.has(key))return [];
      const id=typeof item.id==='string'&&item.id&&!ids.has(item.id)?item.id:makeId('tag');
      ids.add(id);
      Object.assign(item,{id,name});
      if(!Number.isInteger(item.tone)||item.tone<0||item.tone>=tagPalette.length)delete item.tone;
      byName.set(key,item);
      return [item];
    });
    for(const {record} of workspaceTagRecords()){
      if(!Array.isArray(record.tags))continue;
      const tags=new Map();
      for(const raw of record.tags){
        const name=tagName(raw),key=tagKey(name);
        if(!key||tags.has(key))continue;
        if(!byName.has(key))byName.set(key,registerTag(name));
        tags.set(key,byName.get(key).name);
      }
      record.tags=Array.from(tags.values());
    }
  }
  function tagButton(name,action,pressed=false){
    const remove=action==='remove';
    const state=action==='quick'?` aria-pressed="${pressed}"`:(remove?` aria-label="移除标签 ${escapeHTML(name)}"`:'');
    const label=`${pressed?'<span aria-hidden="true">✓ </span>':''}${escapeHTML(name)}${remove?' <span aria-hidden="true">×</span>':''}`;
    return `<button type="button" class="candidate-tag${remove||pressed?' active':''}" data-tag-tone="${businessTagTone(name)}" data-${action}-picker-tag="${escapeHTML(name)}"${state}>${label}</button>`;
  }
  function createTagPicker(host){
    host.innerHTML=`<section class="unified-tag-picker" aria-label="标签">
      <div class="tag-picker-line">
        <strong>标签</strong>
        <div class="tag-picker-values" data-picker-selected role="group" aria-label="其他已选标签"></div>
        <div class="tag-picker-values" data-picker-quick role="group" aria-label="快速选择已有标签"></div>
        <button type="button" class="inline-add-button" data-picker-toggle aria-expanded="false">＋ 搜索或新建标签</button>
        <button type="button" class="text-action tag-picker-manage" data-picker-manage>管理标签</button>
      </div>
      <div class="tag-picker-panel" hidden>
        <div class="tag-picker-search"><input type="search" maxlength="20" aria-label="搜索或新建标签" placeholder="搜索或新建标签…"><button type="button" class="secondary-button" data-picker-create>新建标签</button></div>
        <div class="tag-picker-values" data-picker-results></div>
      </div>
    </section>`;
    const selected=$('[data-picker-selected]',host),quick=$('[data-picker-quick]',host),toggle=$('[data-picker-toggle]',host);
    const panel=$('.tag-picker-panel',host),input=$('input',panel),results=$('[data-picker-results]',panel);
    const create=$('[data-picker-create]',panel);
    let tags=[],quickNames=[];
    function render(){
      const quickKeys=new Set(quickNames.map(tagKey));
      const selectedKeys=new Set(tags.map(tagKey));
      selected.innerHTML=tags.filter(tag=>!quickKeys.has(tagKey(tag))).map(tag=>tagButton(tag,'remove')).join('');
      quick.innerHTML=quickNames.map(name=>tagButton(name,'quick',selectedKeys.has(tagKey(name)))).join('');
      renderResults();
    }
    function renderResults(){
      if(panel.hidden)return;
      const query=tagKey(input.value);
      const selectedKeys=new Set(tags.map(tagKey));
      const matches=(tagCatalog||[]).filter(item=>!selectedKeys.has(tagKey(item.name))&&tagKey(item.name).includes(query));
      results.innerHTML=matches.length?matches.map(item=>tagButton(item.name,'add')).join('')
        :`<span class="tag-picker-empty">${query?'没有匹配的可选标签':'暂无可选标签'}</span>`;
      create.disabled=!query||!!lookupTag(input.value)||selectedKeys.has(query);
    }
    function open(value){
      panel.hidden=!value;
      toggle.setAttribute('aria-expanded',String(value));
      if(value){input.value='';renderResults();input.focus();}
    }
    function add(name){
      tags=uniqueTags([...tags,name]);
      input.value='';
      render();
      input.focus();
    }
    toggle.onclick=()=>{open(panel.hidden);if(panel.hidden)toggle.focus();};
    $('[data-picker-manage]',host).onclick=openTagLibrary;
    input.oninput=renderResults;
    create.onclick=()=>add(input.value);
    host.addEventListener('click',event=>{
      const quickButton=event.target.closest('[data-quick-picker-tag]');
      if(quickButton){
        const name=quickButton.dataset.quickPickerTag;
        const key=tagKey(name);
        tags=quickButton.getAttribute('aria-pressed')==='true'
          ?tags.filter(tag=>tagKey(tag)!==key)
          :uniqueTags([...tags,name]);
        render();
        $$('[data-quick-picker-tag]',quick).find(button=>button.dataset.quickPickerTag===name)?.focus();
        return;
      }
      const picked=event.target.closest('[data-add-picker-tag]');
      const removed=event.target.closest('[data-remove-picker-tag]');
      if(picked)add(picked.dataset.addPickerTag);
      if(removed){tags=tags.filter(tag=>tagKey(tag)!==tagKey(removed.dataset.removePickerTag));render();toggle.focus();}
    });
    host.addEventListener('keydown',event=>{
      if(panel.hidden||event.isComposing)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();open(false);toggle.focus();}
      if(['ArrowDown','ArrowUp'].includes(event.key)&&(event.target===input||results.contains(event.target))){
        const options=$$('button',results);
        const index=options.indexOf(event.target);
        const next=event.key==='ArrowDown'?Math.min(index+1,options.length-1)
          :index===-1?options.length-1:index-1;
        event.preventDefault();
        (options[next]||input).focus();
      }
      if(event.key==='Enter'&&event.target===input){
        event.preventDefault();
        const exact=lookupTag(input.value);
        if(exact&&!tags.some(tag=>tagKey(tag)===tagKey(exact.name)))add(exact.name);
        else if(!create.disabled)create.click();
      }
    });
    tagPickers.add((from,to)=>{
      if(from)tags=uniqueTags(tags.map(tag=>tagKey(tag)===tagKey(from)?to:tag));
      quickNames=quickTagNames();
      render();
    });
    return {
      reset(values){tags=uniqueTags(values);quickNames=quickTagNames();open(false);render();},
      collect(){return uniqueTags(tags);}
    };
  }
  function buildTagLibrary(){
    const host=document.createElement('div');
    host.className='tag-library settings-preference-card';
    host.innerHTML=`<div class="tag-library-toolbar">
      <label class="searchbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg><input type="search" aria-label="搜索标签库" placeholder="搜索标签…"></label>
      <button type="button" class="primary-button" data-library-new>＋ 新建标签</button>
    </div><p class="tag-library-message" role="status"></p>
    <div class="tag-library-editor" hidden></div><div class="tag-library-rows"></div>`;
    $('input',host).oninput=renderTagLibrary;
    $('[data-library-new]',host).onclick=()=>editLibraryTag();
    return host;
  }
  const tagLibrary=buildTagLibrary();
  $('#tagLibraryHome').append(tagLibrary);
  function renderTagLibrary(){
    const query=tagKey($('.tag-library-toolbar input',tagLibrary).value);
    const usage=new Map();
    for(const {type,record} of workspaceTagRecords()){
      for(const name of uniqueTags(record.tags)){
        const key=tagKey(name),counts=usage.get(key)||new Map();
        counts.set(type,(counts.get(type)||0)+1);
        usage.set(key,counts);
      }
    }
    const matches=(tagCatalog||[]).filter(item=>tagKey(item.name).includes(query));
    const rows=$('.tag-library-rows',tagLibrary);
    rows.innerHTML=matches.map(item=>{
      const counts=usage.get(tagKey(item.name));
      const scope=counts?Array.from(counts,([type,count])=>`${type} ${count}`).join(' · '):'尚未使用';
      return `<div class="tag-library-row"><div>${renderBusinessTags([item.name])}<small>${scope}</small></div><button type="button" class="secondary-button" data-edit-library-tag="${escapeHTML(item.id)}" aria-label="编辑标签 ${escapeHTML(item.name)}">编辑</button></div>`;
    }).join('')||'<p class="tag-picker-empty">没有匹配的标签。</p>';
    rows.onclick=event=>{
      const button=event.target.closest('[data-edit-library-tag]');
      if(button)editLibraryTag(tagCatalog.find(item=>item.id===button.dataset.editLibraryTag));
    };
  }
  function editLibraryTag(item){
    const editor=$('.tag-library-editor',tagLibrary);
    editor.innerHTML=`<div class="tag-library-edit-fields">
      <label>标签名称<input type="text" data-library-name maxlength="20"></label>
      <fieldset><legend>标签颜色</legend><div class="tag-picker-values">${tagPalette.map((name,tone)=>
        `<button type="button" class="candidate-tag" data-tag-tone="${tone}" aria-pressed="false">${name}</button>`).join('')}</div></fieldset>
      </div><div class="tag-library-edit-actions">
        <button type="button" class="primary-button" data-library-save>保存标签</button><button type="button" class="secondary-button" data-library-close>关闭编辑</button>
      </div>${item?`<div class="tag-library-merge"><label>合并到<input type="search" data-library-target placeholder="搜索目标标签…" list="tagMergeTargets"></label><datalist id="tagMergeTargets">${tagCatalog.filter(tag=>tag.id!==item.id).map(tag=>`<option value="${escapeHTML(tag.name)}"></option>`).join('')}</datalist><button type="button" class="secondary-button" data-library-merge>合并标签</button></div>`:''}`;
    const input=$('[data-library-name]',editor);
    const message=$('.tag-library-message',tagLibrary);
    const colorButtons=$$('[data-tag-tone]',editor);
    let tone=item?businessTagTone(item.name):null;
    function updateColors(){
      colorButtons.forEach((button,index)=>{
        const active=index===(tone??defaultTagTone(input.value));
        button.setAttribute('aria-pressed',String(active));
        button.classList.toggle('active',active);
      });
    }
    colorButtons.forEach((button,index)=>{button.onclick=()=>{tone=index;updateColors();};});
    input.value=item?.name||'';
    input.oninput=updateColors;
    updateColors();
    message.textContent='';
    editor.hidden=false;
    input.focus();
    function commit(from,to,text){
      if(from){
        for(const {record} of workspaceTagRecords()){
          if(Array.isArray(record.tags))record.tags=uniqueTags(record.tags.map(name=>tagKey(name)===tagKey(from)?to:name));
        }
        const filter=$('#candidateTagFilter');
        if(filter.value===from&&from!==to){
          if(!Array.from(filter.options).some(option=>option.value===to))filter.add(new Option(to,to));
          filter.value=to;
        }
      }
      for(const update of tagPickers)update(from,to);
      renderAll();
      if(activeModulePage==='candidate')renderCandidatePage();
      if(['execution','task-management'].includes(activeModulePage))renderExecutionPage();
      if(activeModulePage==='planning')renderPlanningPage();
      editor.hidden=true;
      renderTagLibrary();
      message.textContent=text;
      $('[data-library-new]',tagLibrary).focus();
    }
    const save=$('[data-library-save]',editor);
    save.onclick=()=>{
      const name=tagName(input.value);
      if(!name){message.textContent='请输入标签名称。';input.focus();return;}
      const existing=lookupTag(name);
      if(existing&&existing!==item){message.textContent='已有同名标签。可直接使用，或将当前标签合并过去。';input.focus();return;}
      const before=item?.name;
      const tag=item||registerTag(name);
      tag.name=name;
      if(tone!==null)tag.tone=tone;
      commit(before,name,'标签已保存。');
    };
    input.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();save.click();}};
    $('[data-library-close]',editor).onclick=()=>{
      editor.hidden=true;message.textContent='';$('[data-library-new]',tagLibrary).focus();
    };
    const merge=$('[data-library-merge]',editor);
    if(merge)merge.onclick=()=>{
      const target=lookupTag($('[data-library-target]',editor).value);
      if(!target||target===item){message.textContent='请选择一个不同的现有标签。';return;}
      if(!confirm(`将「${item.name}」合并到「${target.name}」？所有关联记录会使用目标标签。`))return;
      tagCatalog=tagCatalog.filter(tag=>tag!==item);
      commit(item.name,target.name,'标签已合并。');
    };
  }
  function openTagLibrary(event){
    const trigger=event.currentTarget;
    const dialog=document.createElement('dialog');
    dialog.className='tag-library-dialog';
    dialog.setAttribute('aria-label','管理标签');
    dialog.innerHTML='<header><strong>管理标签</strong><button type="button" class="secondary-button">关闭</button></header>';
    dialog.append(tagLibrary);
    $('header button',dialog).onclick=()=>dialog.close();
    dialog.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation();};
    dialog.onclose=()=>{
      $('#tagLibraryHome').append(tagLibrary);
      dialog.remove();
      trigger.focus();
    };
    renderTagLibrary();
    document.body.append(dialog);
    dialog.showModal();
    $('.tag-library-toolbar input',tagLibrary).focus();
  }
  function businessTagTone(tag){
    const stored=tagCatalog?.find(item=>tagKey(item.name)===tagKey(tag));
    if(Number.isInteger(stored?.tone))return stored.tone;
    return defaultTagTone(tag);
  }
  function defaultTagTone(tag){
    const name=tagKey(tag);
    const confirmedTones={开发:0,产品设计:1,gpt:2};
    if(Object.hasOwn(confirmedTones,name))return confirmedTones[name];
    let hash=0;
    for(const character of name)hash=(Math.imul(hash,31)+character.codePointAt(0))>>>0;
    return hash%5;
  }
  function renderBusinessTags(tags=[]){
    if(!Array.isArray(tags))return '';
    return tags.length?`<div class="business-tag-list">${tags.map(tag=>`<span class="detail-tag" data-tag-tone="${businessTagTone(tag)}">${escapeHTML(tag)}</span>`).join('')}</div>`:'';
  }
  function createRecordContext(host,tagHost){
    host.innerHTML='<div data-record-tags></div><div data-context-checklist></div>';
    const tags=$('[data-record-tags]',host);
    if(tagHost)tagHost.append(tags);
    const picker=createTagPicker(tags);
    const editor=workspaceData.createCandidateMaterialsEditor($('[data-context-checklist]',host),showToast);
    return {
      reset(record={}){picker.reset(record.tags);editor.reset(record);},
      collect(){return {...editor.collect(),tags:picker.collect()};}
    };
  }
  function renderRecordContextSummary(record){
    return `${record.tags?.length?`<div class="detail-section"><div class="detail-section-label">标签</div>${renderBusinessTags(record.tags)}</div>`:''}
      ${record.materials?.length||record.checklist?.length?`<div class="detail-section"><div class="detail-section-label">清单</div><div data-record-context-summary></div></div>`:''}`;
  }
  function mountRecordContextSummary(pane,record){
    const host=$('[data-record-context-summary]',pane);
    if(host)workspaceData.renderCandidateMaterialsOverview(host,record);
  }
  const captureTagPicker=createTagPicker($('#candidateTagOptions'));
  const detailTagPicker=createTagPicker($('#candidateDetailTagOptions'));
  const createSharedContext=createRecordContext($('#createSharedContext'),$('#createTagFields'));
  const taskSharedContext=createRecordContext($('#editTaskSharedContext'));
  const executionSharedContext=createRecordContext($('#executionSharedContext'));
  const eventSharedContext=createRecordContext($('#editEventSharedContext'));
  const stageSharedContext=createRecordContext($('#stageSharedContext'),$('#stageTagFields'));
  function resetGoalStages(){
    $('#goalStages').innerHTML='<div class="list-empty-hint">暂未拆分阶段，可以创建目标后再补充。</div>';
  }
  function addGoalStage(value='',id='',focus=true){
    const list=$('#goalStages');
    if(list.querySelector('.list-empty-hint'))list.innerHTML='';
    const row=document.createElement('div');
    row.className='task-subtask-row goal-stage-row';
    row.dataset.stageId=id;
    row.innerHTML='<span class="task-subtask-index"></span><input type="text" maxlength="120" data-goal-stage placeholder="输入阶段名称…"><button type="button" class="repeat-remove" data-remove-goal-stage aria-label="删除阶段">×</button>';
    row.querySelector('input').value=value;
    list.appendChild(row);
    [...list.querySelectorAll('.goal-stage-row')].forEach((item,index)=>item.querySelector('.task-subtask-index').textContent=String(index+1).padStart(2,'0'));
    if(focus)row.querySelector('input').focus();
  }
  function collectGoalStages(goal){
    const old=goalProgress(goal||{}).stages;
    return $$('#goalStages .goal-stage-row').flatMap(row=>{
      const title=$('[data-goal-stage]',row).value.trim();
      if(!title)return [];
      const id=row.dataset.stageId||makeId('stage');
      return [{done:false,status:'not_started',...old.find(stage=>stage.id===id),id,title}];
    });
  }
  function collectCandidateList(selector, fields){
    return $$(selector).map(row=>fields.map(field=>(row.querySelector(field)?.value||'').trim()))
      .filter(values=>values.some(Boolean));
  }

  function resetTaskSubtasks(){
    $('#taskSubtasks').innerHTML='<div class="list-empty-hint">还没有子任务，可以直接创建，也可以稍后拆分。</div>';
  }
  function addTaskSubtask(value=''){
    const list=$('#taskSubtasks');
    if(list.querySelector('.list-empty-hint'))list.innerHTML='';
    const row=document.createElement('div');
    row.className='task-subtask-row';
    row.innerHTML='<span class="task-subtask-index"></span><input type="text" maxlength="160" data-task-subtask placeholder="输入一个具体步骤…"><button type="button" class="repeat-remove" data-remove-task-subtask aria-label="删除子任务">×</button>';
    row.querySelector('input').value=value;
    list.appendChild(row);
    [...list.querySelectorAll('.task-subtask-row')].forEach((item,index)=>item.querySelector('.task-subtask-index').textContent=String(index+1).padStart(2,'0'));
    row.querySelector('input').focus();
  }
  function collectTaskSubtasks(){
    return $$('#taskSubtasks [data-task-subtask]').map(input=>input.value.trim()).filter(Boolean);
  }

  function resetEditTaskSubtasks(){
    $('#editTaskSubtasks').innerHTML='<div class="list-empty-hint">还没有子任务，可以稍后拆分。</div>';
  }
  function addEditTaskSubtask(value='',id=''){
    const list=$('#editTaskSubtasks');
    if(list.querySelector('.list-empty-hint'))list.innerHTML='';
    const row=document.createElement('div');
    row.className='task-subtask-row';
    row.dataset.subtaskId=id;
    row.innerHTML='<span class="task-subtask-index"></span><input type="text" maxlength="160" data-edit-task-subtask placeholder="输入一个具体步骤…"><button type="button" class="repeat-remove" data-remove-edit-task-subtask aria-label="删除子任务">×</button>';
    row.querySelector('input').value=value;
    list.appendChild(row);
    [...list.querySelectorAll('.task-subtask-row')].forEach((item,index)=>item.querySelector('.task-subtask-index').textContent=String(index+1).padStart(2,'0'));
    row.querySelector('input').focus();
  }
  function collectEditTaskSubtasks(parent){
    const previous=new Map(taskSubtasks(parent).map(row=>[row.id,row]));
    return $$('#editTaskSubtasks [data-edit-task-subtask]').flatMap(input=>{
      const title=input.value.trim(),old=previous.get(input.closest('.task-subtask-row').dataset.subtaskId);
      return title?[buildTaskSubtask(parent,title,old)]:[];
    });
  }
  function buildTaskSubtask(parent,title,previous){
    return {
      status:'not_started',estimate:parent.estimate||45,executionSessions:[],
      ...previous,id:previous?.id||makeId('sub'),title,parentTaskId:parent.id
    };
  }
  function taskDeadlineDateValue(task){
    if(task.deadlineAt)return task.deadlineAt;
    const match=String(task.deadline||'').match(/(\d{1,2})月(\d{1,2})日/);
    if(!match)return '';
    return `${selectedDate.getFullYear()}-${pad(Number(match[1]))}-${pad(Number(match[2]))}`;
  }
  function openTaskEditModal(taskId,subtaskId){
    const task=tasks.find(item=>item.id===taskId);
    if(!task)return;
    editingTaskId=taskId;
    $('#editingTaskId').value=taskId;
    $('#editTaskName').value=task.title||'';
    $('#editTaskCollection').value=task.collection||task.goal||'工作 / RINGS';
    setPreferenceChoice('editTaskPriority',task.priority||'medium');
    $('#editTaskEstimate').value=String(Math.max(1,Number(task.estimate)||45));
    $('#editTaskDeadline').value=taskDeadlineDateValue(task);
    setPreferenceChoice('editTaskStatus',taskStatus(task));
    $('#editTaskNote').value=task.note||'';
    taskSharedContext.reset(task);
    showBasicFields('taskEditForm');
    renderPlanningChoice($('#editGoal'),$('#editGoalChoices'),goals,taskGoalId(task),'不关联目标','搜索目标名称',
      value=>renderTaskStageChoice('edit',value));
    renderTaskStageChoice('edit',$('#editGoal').value,task.stageId);
    resetEditTaskSubtasks();
    taskSubtasks(task).forEach(row=>addEditTaskSubtask(row.title,row.id));
    if(!(task.subtasks||[]).length)resetEditTaskSubtasks();
    dialogs.open($('#taskEditBackdrop'));
    const subtaskInput=subtaskId
      ?$(`[data-subtask-id="${CSS.escape(subtaskId)}"] [data-edit-task-subtask]`,$('#editTaskSubtasks'))
      :null;
    setTimeout(()=>(subtaskInput||$('#editTaskName')).focus(),40);
  }

  function renderPlanningChoice(field,choices,items,selected,emptyLabel,searchLabel,onChange=()=>{},alwaysShowClear=false,directLimit=6){
    choices.onfocusout=null;
    choices.onkeydown=null;
    choices.onclick=event=>{
      const button=event.target.closest('[data-goal-choice]');
      if(!button)return;
      const value=button.dataset.goalChoice;
      renderPlanningChoice(field,choices,items,value,emptyLabel,searchLabel,onChange,alwaysShowClear,directLimit);
      onChange(field.value);
      ($('.choice-trigger',choices)||$$('[data-goal-choice]',choices).find(item=>item.dataset.goalChoice===value)||$('button',choices))?.focus();
    };
    field.value=items.some(goal=>goal.id===selected)?selected:'';
    const goalButton=goal=>`<button type="button" class="choice-button" data-goal-choice="${escapeHTML(goal.id)}" aria-pressed="${goal.id===field.value}" title="${escapeHTML(goal.title)}">${escapeHTML(goal.title)}</button>`;
    const clear=goalButton({id:'',title:emptyLabel});
    if(items.length<=directLimit){
      choices.innerHTML=items.length||alwaysShowClear?`<div class="choice-group">${alwaysShowClear?clear:''}${items.map(goalButton).join('')}</div>${field.value&&!alwaysShowClear?`<div class="choice-clear">${clear}</div>`:''}`:'<span class="choice-empty">暂无可选项</span>';
      return;
    }
    const title=items.find(goal=>goal.id===field.value)?.title||emptyLabel;
    choices.innerHTML=`
      <button type="button" class="choice-trigger" aria-expanded="false" aria-controls="${field.id}-panel"><span>${escapeHTML(title)}</span><span aria-hidden="true">⌄</span></button>
      <div class="choice-panel" id="${field.id}-panel" hidden>
        <input type="search" placeholder="${searchLabel}…" aria-label="${searchLabel}">
        <div class="choice-results"></div><div class="choice-clear">${clear}</div>
      </div>`;
    const trigger=$('.choice-trigger',choices);
    const panel=$('.choice-panel',choices);
    const search=$('input',panel);
    const results=$('.choice-results',panel);
    function filter(){
      const query=search.value.trim().toLowerCase();
      const matches=items.filter(goal=>goal.title.toLowerCase().includes(query));
      results.innerHTML=matches.length?matches.map(goalButton).join(''):'<div class="choice-empty" role="status">没有匹配结果</div>';
    }
    function toggle(open){
      panel.hidden=!open;
      trigger.setAttribute('aria-expanded',String(open));
      if(open){
        search.value='';
        filter();
        search.focus();
      }
    }
    trigger.onclick=()=>toggle(panel.hidden);
    search.oninput=filter;
    choices.onkeydown=event=>{
      if(panel.hidden||event.isComposing)return;
      if(event.key==='Escape'){
        event.stopPropagation();
        event.preventDefault();
        toggle(false);
        trigger.focus();
      }else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        const buttons=$$('[data-goal-choice]',panel);
        const index=buttons.indexOf(document.activeElement);
        event.preventDefault();
        (event.key==='ArrowDown'?buttons[index+1]:buttons[index<0?buttons.length-1:index-1]||search)?.focus();
      }else if(event.key==='Enter'&&event.target===search){
        event.preventDefault();
        $('button',results)?.click();
      }
    };
    choices.onfocusout=event=>{if(!choices.contains(event.relatedTarget))toggle(false);};
  }

  function renderTaskStageChoice(prefix,goalId,stageId=''){
    const goal=goals.find(item=>item.id===goalId);
    const section=$('#'+prefix+'StageField');
    section.hidden=!goal;
    renderPlanningChoice($('#'+prefix+'Stage'),$('#'+prefix+'StageChoices'),goal?.stages||[],
      stageId,'直接归属目标','搜索阶段名称');
  }
  function taskGoalId(task){
    const parent=parentOfSubtask(task);
    if(parent)return taskGoalId(parent);
    if(Object.hasOwn(task,'goalId'))return task.goalId||'';
    const matches=goals.filter(goal=>task.goal===goal.title||task.collection===goal.title);
    return matches.length===1?matches[0].id:'';
  }
  function validTaskPlacement(goalId,stageId){
    const goal=goals.find(item=>item.id===goalId);
    return (!goalId||Boolean(goal))&&(!stageId||Boolean(goal?.stages.some(stage=>stage.id===stageId)));
  }
  function assignTaskPlacement(task,goalId,stageId){
    task.goalId=goalId||null;
    task.stageId=stageId||null;
    task.goal=goals.find(goal=>goal.id===goalId)?.title||task.collection||'未分类';
    for(const plan of plans)if(plan.taskId===task.id)plan.meta=task.goal;
  }
  function refreshGoalOptions(selected=$('#createGoal').value,stageId=''){
    renderPlanningChoice($('#createGoal'),$('#createGoalChoices'),goals,selected,'不关联目标','搜索目标名称',
      value=>renderTaskStageChoice('create',value));
    renderTaskStageChoice('create',$('#createGoal').value,stageId);
  }
  let reschedulingPlanId=null;
  function openCreate(type='candidate', showPicker=true, presetCategory='memo', {lockCategory=false}={}){
    const requestedTaskKind=type==='habit'?'habit':'standard';
    if(type==='habit')type='task';
    selectedCreateType=type;
    showCreateTypePicker=showPicker;
    lockCaptureCategory=lockCategory;
    selectedTaskKind=requestedTaskKind;
    selectedPlanMode='backlog';
    $('#createName').value='';
    $('#createNote').value='';
    resetCandidateCapture(presetCategory);
    resetTaskSubtasks();
    resetGoalStages();
    createSharedContext.reset();
    $('#goalStartInput').value='';
    $('#goalCriteriaInput').value='';
    $('[name=goalType][value=outcome]').checked=true;
    $('#goalDueInput').value='';
    renderGoalDirectionChoice(type==='goal'&&$('#planningPage').classList.contains('active')?planningDirection:'');
    $('[name=goalPriority][value=medium]').checked=true;
    $('[name=goalStatus][value=active]').checked=true;
    updateGoalTypeFields();
    editingGoalId=null;
    $('#nextStepFromPool').checked=false;
    $('#nextStepContinue').checked=false;
    $('#eventEndTime').value='';
    $('#createDeadline').value='';
    $('#createEstimate').value=appPreferences.defaultEstimate;
    $('#createCollection').value='工作 / RINGS';
    setPreferenceChoice('createPriority','medium');
    refreshGoalOptions('');
    $('#createPlanDate').value=toISO(selectedDate);
    $('#createPlanTime').value='14:00';
    updateCreateFields();
    showBasicFields('createForm');
    dialogs.open($('#createBackdrop'));
    $('#createName').focus();
  }
  function closeModals(){dialogs.closeModals();focusCreateParentTaskId=null;focusCaptureParentTaskId=null;}
  function isPlanningIntake(){
    return activeModulePage==='planning'||activeModulePage==='execution';
  }
  function updateCreateFields(){
    const type=selectedCreateType;
    $('#createForm').dataset.createType=type;
    const isTask=type==='task';
    const isEvent=type==='event';
    const isGoal=type==='goal';
    const isCandidate=type==='candidate';
    const labels={
      candidate:{title:'快速捕捉候选事项',subtitle:'先记录信息，不必立即决定是否执行。',context:'',name:'事项名称 *',placeholder:'输入事项名称',button:'保存候选事项',footer:''},
      task:{title:'新建 Task',subtitle:'Task 是执行事项，可选择普通任务或习惯，并可拆分为子任务。',context:'Task = 执行事项',name:'任务名称 *',placeholder:'例如：整理 RINGS 数据模型…',button:'创建 Task',footer:'暂不安排会先进入未安排任务池；具体时间可在后续排期时确认。'},
      goal:{title:'创建目标',subtitle:'定义希望实现的结果，可选拆分为多个子阶段。',context:'',name:'目标名称 *',placeholder:'描述你希望实现的结果…',button:'创建目标',footer:'子阶段用于拆解目标，不会自动创建执行任务。'},
      event:{title:'新建 Calendar Event',subtitle:'记录日历事项；先确定开始时间，结束时间可以事后补录。',context:'Event = 日历事件',name:'事件名称 *',placeholder:'例如：项目沟通会议…',button:'创建事件',footer:'结束时间可以先留空，事件结束后再补充实际时间。'}
    };
    const item=labels[type];
    $('#createTypePickerWrap').style.display=showCreateTypePicker?'block':'none';
    $('#createFormDivider').style.display=showCreateTypePicker?'block':'none';
    $('#taskDetailFields').style.display=isTask?'block':'none';
    $('#candidateDetailFields').style.display=isCandidate?'block':'none';
    $('#candidateCaptureCategorySection').hidden=lockCaptureCategory;
    $('#eventFields').style.display=isEvent?'grid':'none';
    $('#eventEndHint').style.display=isEvent?'block':'none';
    $('#eventTime').required=isEvent;
    $('#goalDetailFields').style.display=isGoal?'block':'none';
    const noteSection=$('#createNoteSection');
    if(isGoal)$('#goalContextSlot').append(noteSection);
    else $('#genericContextFields').insertBefore(noteSection,$('#createSharedContext'));
    const tagFields=$('#createTagFields');
    tagFields.hidden=isCandidate;
    if(isGoal)$('#goalTagSlot').append(tagFields);
    else $('#taskDetailFields').before(tagFields);
    const intake=isTask&&isPlanningIntake();
    $('#createScheduleOptions').hidden=intake;
    $('#taskNextStepSection').style.display=isTask&&!intake?'block':'none';
    $('#genericContextFields').style.display=isCandidate?'none':'block';
    $('#candidateChecklist').hidden=!isCandidate;
    $('#createForm-checklist [data-context-checklist]').hidden=isCandidate;
    $('#createTitle').textContent=intake?'任务入库':item.title;
    $('#createSubtitle').textContent=intake?'填写任务归属，并拆成可独立安排的子任务。':item.subtitle;
    $('#createContextHint').textContent=item.context;
    $('#createNameLabel').textContent=item.name;
    $('#createName').placeholder=item.placeholder;
    $('#createSubmitButton').textContent=intake?'保存入库':item.button;
    updateQuickCreateButton();
    $('#createFooterNote').textContent=intake?'入库后可在调度首页安排时间。':item.footer;
    if(isGoal&&editingGoalId){$('#createTitle').textContent='编辑目标';$('#createSubmitButton').textContent='保存修改';}
    if(isEvent){
      $('#eventDate').value=toISO(selectedDate);
      $('#eventTime').value='14:00';
      $('#eventEndTime').value='';
    }
    $$('#createTypePicker [data-create-type]').forEach(button=>{
      const active=button.dataset.createType===type;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    updateTaskKindOptions();
    updatePlanModeOptions();
  }
  function updateQuickCreateButton(){
    const button=$('#createStartTaskNow');
    button.hidden=selectedCreateType!=='task'||selectedTaskKind==='habit'||isPlanningIntake();
    button.disabled=button.hidden;
  }
  function updateTaskKindOptions(){
    updateQuickCreateButton();
    $$('[data-task-kind]').forEach(button=>{
      const active=button.dataset.taskKind===selectedTaskKind;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    $('#taskKindHint').textContent=selectedTaskKind==='habit'
      ?'习惯：可重复执行的行为；可以将一次行为拆分成多个子任务。'
      :'普通任务：一次性或阶段性的执行事项。';
    $('#taskSubtasksHint').textContent=selectedTaskKind==='habit'
      ?'把一次习惯行为拆成可执行步骤，例如：准备 → 执行 → 记录'
      :'将一个较大的执行事项拆成可逐步完成的小步骤';
  }
  function updatePlanModeOptions(){
    if(isPlanningIntake())selectedPlanMode='backlog';
    $$('[data-plan-mode]').forEach(button=>{
      const active=button.dataset.planMode===selectedPlanMode;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    $('#taskScheduleFields').style.display=selectedPlanMode==='backlog'?'none':'grid';
    $('#planDateField').style.display=selectedPlanMode==='date'?'grid':'none';
    $('#planModeHint').textContent=selectedPlanMode==='backlog'
      ?'先保存到未安排任务池；之后点击「安排到时间」时，再确认具体日期和开始时间。'
      :selectedPlanMode==='today'
        ?'将任务安排到今天；现在确认开始时间，之后仍可调整。'
        :'选择计划日期并确认开始时间；Deadline 仍然独立保留。';
    if(selectedPlanMode==='today')$('#createPlanDate').value=toISO(selectedDate);
    updateNextStepOptions();
  }
  function updateNextStepOptions(){
    const backlog=selectedPlanMode==='backlog';
    $('#taskNextStepBacklog').style.display=backlog?'block':'none';
    $('#taskNextStepScheduled').style.display=backlog?'none':'block';
    $('#nextStepFromPool').checked=false;
    $('#nextStepContinue').checked=false;
  }
  function openPlanModal(taskId,defaults={},planId=null){
    const task=executionTask(taskId);
    if(!task){showToast('找不到对应的执行任务。');return;}
    if(!defaults.fromPlanning)showModulePage('home');
    reschedulingPlanId=planId||null;
    const currentPlan=reschedulingPlanId?plans.find(p=>p.id===reschedulingPlanId):null;
    const locked=defaults.fromPlanning||(task.parentTaskId&&!defaults.taskChoices);
    const choices=locked?[task]:(defaults.taskChoices||tasks);
    $('#planTask').innerHTML=choices.map(t=>`<option value="${escapeHTML(t.id)}" ${t.id===taskId?'selected':''}>${escapeHTML(executionTitle(t))}</option>`).join('');
    $('#planTask').disabled=Boolean(reschedulingPlanId||locked);
    $('#planDate').value=defaults.date||currentPlan?.date||toISO(selectedDate);
    $('#planDuration').value=String(defaults.duration||currentPlan?.duration||task.estimate||parentOfSubtask(task)?.estimate||45);
    $('#planTime').value=defaults.time||(currentPlan?minutesText(currentPlan.start):'14:00');
    $('#deletePlanButton').style.display=reschedulingPlanId?'block':'none';
    dialogs.open($('#planBackdrop'));
    if(defaults.fromPlanning)$('#planTime').focus();
  }

  function openPlanningTaskSchedule(task){
    const now=new Date();
    const plan=latestTaskPlan(task);
    if(plan&&planEndDateTime(plan)>now){openPlanModal(task.id,{fromPlanning:true},plan.id);return;}
    const next=new Date(now);
    next.setHours(0,Math.ceil((now.getHours()*60+now.getMinutes()+1)/DAY_SLOT_MINUTES)*DAY_SLOT_MINUTES,0,0);
    openPlanModal(task.id,{fromPlanning:true,date:toISO(next),time:minutesText(next.getHours()*60+next.getMinutes())});
  }

  function openEventEndModal(eventId){
    const item=plans.find(p=>p.id===eventId&&p.type==='event');
    if(!item)return;
    $('#editingEventId').value=eventId;
    $('#eventEndTitle').textContent='编辑日历事件';
    $('#eventEditName').value=item.title;
    $('#eventEditNote').value=item.note||'';
    eventSharedContext.reset(item);
    showBasicFields('eventEndForm');
    $('#eventEndEditDate').value=item.date;
    $('#eventEndEditStart').value=minutesText(item.start);
    const recordedEnd=item.start+item.duration;
    $('#eventEndEditTime').value=item.endTime||(!item.endPending&&recordedEnd<DAY_MINUTES?minutesText(recordedEnd):'');
    $('#eventEndSubtitle').textContent=item.endPending
      ?'该事件尚未记录结束时间，可以在结束后补充实际时间。'
      :'可以修正已记录的结束时间。';
    dialogs.open($('#eventEndBackdrop'));
  }

  $$('.view-switch button').forEach(b=>b.addEventListener('click',()=>{currentView=b.dataset.view;renderAll();}));
  bindTabKeys($$('.view-switch button'));
  $('#prevDate').addEventListener('click',()=>changePeriod(-1));
  $('#nextDate').addEventListener('click',()=>changePeriod(1));
  $('#goToday').addEventListener('click',()=>{selectedDate=new Date();renderAll();if(currentView==='day')focusDayTime();});
  $('#showAllDay').addEventListener('click',()=>jumpDayAxis(0));
  $('#jumpToNow').addEventListener('click',focusDayTime);
  $('#arrangeDayTask').addEventListener('click',()=>{
    const now=new Date();
    const base=toISO(now)===toISO(selectedDate)?now.getHours()*60+now.getMinutes():9*60;
    arrangeDaySlot(Math.min(DAY_MINUTES-DAY_SLOT_MINUTES,Math.ceil(base/DAY_SLOT_MINUTES)*DAY_SLOT_MINUTES));
  });
  $('#addEditTaskSubtask').addEventListener('click',()=>addEditTaskSubtask());
  $('#editTaskSubtasks').addEventListener('click',e=>{
    if(e.target.closest('[data-remove-edit-task-subtask]')){
      e.target.closest('.task-subtask-row').remove();
      const rows=[...$('#editTaskSubtasks').querySelectorAll('.task-subtask-row')];
      rows.forEach((row,index)=>row.querySelector('.task-subtask-index').textContent=String(index+1).padStart(2,'0'));
      if(!rows.length)resetEditTaskSubtasks();
    }
  });
  $('#taskEditForm').addEventListener('submit',e=>{
    e.preventDefault();
    const task=tasks.find(item=>item.id===$('#editingTaskId').value);
    const title=$('#editTaskName').value.trim();
    const estimate=Math.max(1,Number($('#editTaskEstimate').value)||1);
    if(!task||!title)return;
    const shared=taskSharedContext.collect();
    if(shared.issue){showToast(shared.issue);return;}
    const goalId=$('#editGoal').value;
    const stageId=$('#editStage').value;
    if(!validTaskPlacement(goalId,stageId)){showToast('目标或阶段已变更，请重新选择。');return;}
    const subtasks=collectEditTaskSubtasks(task);
    if(!validateSubtaskRemoval(task,subtasks)){
      showToast('有排期或执行记录的子任务需要保留。');
      return;
    }
    Object.assign(task,shared);
    const collection=$('#editTaskCollection').value;
    const deadlineValue=$('#editTaskDeadline').value;
    task.title=title;
    task.collection=collection;
    assignTaskPlacement(task,goalId,stageId);
    task.priority=$('[name=editTaskPriority]:checked').value;
    task.estimate=estimate;
    task.deadlineAt=deadlineValue||null;
    task.deadline=deadlineValue?`${Number(deadlineValue.slice(5,7))}月${Number(deadlineValue.slice(8,10))}日`:'无期限';
    task.note=$('#editTaskNote').value.trim();
    task.subtasks=subtasks;
    for(const subtask of subtasks){
      for(const plan of taskPlanList(subtask)){plan.title=executionTitle(subtask);plan.meta=task.goal;}
    }
    plans.forEach(plan=>{
      if(plan.taskId===task.id){plan.title=task.title;plan.duration=task.estimate;plan.meta=task.goal;}
    });
    closeModals();
    renderAll();
    renderExecutionPage();
    if($('#planningPage').classList.contains('active'))renderPlanningPage();
    showToast('任务已更新。');
  });

  $('#poolSearch').addEventListener('input',renderPool);
  $('#scheduleTaskScope').addEventListener('change',renderPool);
  $('#poolList').addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.dataset.arrange)openPoolPlan(button.dataset.arrange);
    if(button.dataset.recordHabit)recordScheduledHabit(button.dataset.recordHabit);
    if(button.dataset.poolFocus){
      const task=executionTask(button.dataset.poolFocus);
      if(task)openFocus(task.id,latestTaskPlan(task)?.id||null);
    }
    if(button.dataset.editTask){
      const task=executionTask(button.dataset.editTask);
      if(task?.parentTaskId)showExecutionTask(task);
      else if(task)openTaskEditModal(task.id);
    }
  });
  $('#priorityFilter').addEventListener('click',()=>{
    const order=['all','high','medium','low'];activeFilter=order[(order.indexOf(activeFilter)+1)%order.length];
    $('#priorityFilter').textContent=({all:'全部优先级⌄',high:'高优先级⌄',medium:'中优先级⌄',low:'低优先级⌄'})[activeFilter];renderPool();
  });
  $('#addTaskFromPoolTop').addEventListener('click',()=>openCreate('task',false));
  $('#topCreate').addEventListener('click',()=>openCreate('candidate',true));
  $$('[data-create]').forEach(b=>b.addEventListener('click',()=>{
    if(b.dataset.create==='habit'){
      openExecutionEditor('habit');
    }else openCreate(b.dataset.create,false);
  }));
  $$('#createTypePicker [data-create-type]').forEach(button=>button.addEventListener('click',()=>{
    selectedCreateType=button.dataset.createType;
    updateCreateFields();
  }));
  const categoryEntries=Object.entries(candidateTypeName);
  $('#candidateCategoryOptions').innerHTML=categoryEntries.map(([key,label])=>
    `<button type="button" class="candidate-category" data-candidate-category="${key}" aria-pressed="false">${label}</button>`).join('');
  $('#candidateTabs').innerHTML=[['all','全部分类'],...categoryEntries].map(([key,label])=>
    `<button type="button" class="module-tab" data-candidate-filter="${key}" aria-pressed="false">${label}</button>`).join('');
  const detailCategory=$('#candidateEditCategory');
  const detailCategorySearch=$('#candidateEditCategorySearch');
  const detailCategoryOptions=$('#candidateEditCategoryOptions');
  detailCategoryOptions.innerHTML=categoryEntries.map(([key,label])=>
    `<button type="button" data-edit-category="${key}" aria-pressed="false">${label}</button>`).join('');
  function setCandidateDetailCategory(key){
    const category=candidateCategory(key);
    $('#candidateDetailType').value=category;
    $('#candidateEditCategoryTrigger').textContent=candidateTypeName[category];
    $$('[data-edit-category]',detailCategoryOptions).forEach(button=>
      button.setAttribute('aria-pressed',String(button.dataset.editCategory===category)));
  }
  function filterCandidateDetailCategories(){
    const query=detailCategorySearch.value.trim();
    const options=$$('[data-edit-category]',detailCategoryOptions);
    options.forEach(button=>{button.hidden=!button.textContent.includes(query);});
    $('#candidateEditCategoryEmpty').hidden=options.some(button=>!button.hidden);
  }
  detailCategorySearch.addEventListener('input',filterCandidateDetailCategories);
  detailCategory.addEventListener('toggle',()=>{
    if(!detailCategory.open)return;
    detailCategorySearch.value='';
    filterCandidateDetailCategories();
    detailCategorySearch.focus();
  });
  detailCategorySearch.addEventListener('keydown',event=>{
    if(event.isComposing)return;
    if(event.key==='Enter'){event.preventDefault();$('[data-edit-category]:not([hidden])',detailCategoryOptions)?.click();}
    if(event.key==='ArrowDown'){event.preventDefault();$('[data-edit-category]:not([hidden])',detailCategoryOptions)?.focus();}
  });
  detailCategoryOptions.addEventListener('click',event=>{
    const button=event.target.closest('[data-edit-category]');
    if(!button)return;
    setCandidateDetailCategory(button.dataset.editCategory);
    detailCategory.open=false;
    $('#candidateEditCategoryTrigger').focus();
  });
  detailCategoryOptions.addEventListener('keydown',event=>{
    if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
    const options=$$('[data-edit-category]:not([hidden])',detailCategoryOptions);
    const index=options.indexOf(event.target);
    if(index<0)return;
    event.preventDefault();
    const next=options[index+(event.key==='ArrowDown'?1:-1)];
    (next||detailCategorySearch).focus();
  });
  $$('[data-candidate-category]').forEach(button=>button.addEventListener('click',()=>{
    if(lockCaptureCategory)return;
    selectedCandidateCategory=button.dataset.candidateCategory;updateCandidateCategoryOptions();
  }));
  $('#addGoalStage').addEventListener('click',()=>addGoalStage());
  $('#goalStages').addEventListener('click',e=>{
    if(e.target.closest('[data-remove-goal-stage]')){
      e.target.closest('.goal-stage-row').remove();
      const rows=[...$('#goalStages').querySelectorAll('.goal-stage-row')];
      rows.forEach((row,index)=>row.querySelector('.task-subtask-index').textContent=String(index+1).padStart(2,'0'));
      if(!rows.length)resetGoalStages();
    }
  });
  $$('[data-task-kind]').forEach(button=>button.addEventListener('click',()=>{
    selectedTaskKind=button.dataset.taskKind;updateTaskKindOptions();
  }));
  $('#addTaskSubtask').addEventListener('click',()=>addTaskSubtask());
  $('#taskSubtasks').addEventListener('click',e=>{
    if(e.target.closest('[data-remove-task-subtask]')){
      e.target.closest('.task-subtask-row').remove();
      const rows=[...$('#taskSubtasks').querySelectorAll('.task-subtask-row')];
      rows.forEach((row,index)=>row.querySelector('.task-subtask-index').textContent=String(index+1).padStart(2,'0'));
      if(!rows.length)resetTaskSubtasks();
    }
  });
  $$('[data-plan-mode]').forEach(button=>button.addEventListener('click',()=>{
    selectedPlanMode=button.dataset.planMode;updatePlanModeOptions();
  }));
  $('#createForm').addEventListener('submit',e=>{
    e.preventDefault();
    const type=selectedCreateType,title=$('#createName').value.trim();
    if(!title)return;
    let followUpPlan=null,quickCreatedTask=null;
    const existingGoal=type==='goal'&&goals.find(goal=>goal.id===editingGoalId);
    if(type==='goal'&&editingGoalId&&!existingGoal){showToast('找不到要编辑的目标。');return;}
    const shared=type==='candidate'?null:createSharedContext.collect();
    if(shared?.issue){showToast(shared.issue);return;}
    const genericContext=$('#createNote').value.trim();

    if(type==='task'){
      const intake=isPlanningIntake();
      if(intake)selectedPlanMode='backlog';
      const planDate=selectedPlanMode==='today'?toISO(selectedDate):selectedPlanMode==='date'?$('#createPlanDate').value:null;
      if(selectedPlanMode!=='backlog'&&!planDate){showToast('请先选择计划日期。');return;}
      const id=makeId('t');
      const estimate=Math.max(1,Number($('#createEstimate').value)||appPreferences.defaultEstimate);
      const collection=$('#createCollection').value;
      const goalId=$('#createGoal').value;
      const stageId=$('#createStage').value;
      if(!validTaskPlacement(goalId,stageId)){showToast('目标或阶段已变更，请重新选择。');return;}
      const selectedGoal=goals.find(g=>g.id===goalId);
      const goalTitle=selectedGoal?.title||collection;
      const deadlineValue=$('#createDeadline').value;
      const deadlineLabel=deadlineValue?`${Number(deadlineValue.slice(5,7))}月${Number(deadlineValue.slice(8,10))}日`:'未设置';
      const task={
        id,title,estimate,priority:$('[name=createPriority]:checked').value,goal:goalTitle,goalId:goalId||null,stageId:stageId||null,deadline:deadlineLabel,
        collection,kind:selectedTaskKind,subtasks:collectTaskSubtasks(),
        deadlineAt:deadlineValue||null,note:genericContext,...shared,done:false,status:'not_started',
        executionSessions:[],thoughts:[],statusReason:''
      };
      if(focusCreateParentTaskId){
        const parent=tasks.find(x=>x.id===focusCreateParentTaskId);
        if(parent){parent.continuationTaskIds=Array.isArray(parent.continuationTaskIds)?parent.continuationTaskIds:[];if(!parent.continuationTaskIds.includes(id))parent.continuationTaskIds.push(id);task.createdFromTaskId=parent.id;}
        focusCreateParentTaskId=null;
      }
      if(!intake&&e.submitter?.id==='createStartTaskNow'&&selectedTaskKind!=='habit')quickCreatedTask=task;
      if(selectedPlanMode!=='backlog'){
        const [hour,minute]=($('#createPlanTime').value||'09:00').split(':').map(Number);
        const start=hour*60+minute;
        tasks.unshift(task);
        plans.push({id:makeId('p'),taskId:id,title,date:planDate,start,duration:estimate,type:'task',done:false,meta:goalTitle,kind:selectedTaskKind});
        selectedDate=fromISO(planDate);currentView='day';
        renderAll();renderExecutionPage();
        showToast(`Task 已创建，并安排在 ${planDate} ${minutesText(start)}。`);
        if($('#nextStepContinue').checked){
          const nextTask=tasks.find(t=>t.id!==id&&!t.done&&!taskIsScheduled(t));
          if(nextTask){
            const total=start+estimate;
            const nextDate=toISO(addDays(fromISO(planDate),Math.floor(total/1440)));
            followUpPlan={taskId:nextTask.id,defaults:{date:nextDate,time:minutesText(total%1440)}};
          }else showToast('当前没有下一项未安排任务可衔接。');
        }
      }else{
        tasks.unshift(task);
        renderAll();
        if(['execution','task-management'].includes(activeModulePage)){
          selectedExecutionId=task.id;
          execFilter='task';
          $('#executionStatus').value=activeModulePage==='task-management'?'any':'active';
          $('#executionSearch').value='';
          $('#taskManagementPlacement').value='';
          $('#taskManagementTag').value='';
        }
        showToast(intake?'任务已入库，可在调度首页安排时间。':'任务已加入未安排任务池。');
        if(!intake&&$('#nextStepFromPool').checked)followUpPlan={taskId:id,defaults:{date:toISO(selectedDate),time:'14:00'}};
      }
    }else if(type==='candidate'){
      const {checklist,materials,issue}=captureMaterialsEditor.collect();
      if(issue){showToast(issue);return;}
      const candidate={
        id:makeId('c'),title,category:selectedCandidateCategory,tags:captureTagPicker.collect(),
        context:$('#candidateContextNote').value.trim(),source:$('#candidateCaptureSource').value.trim(),checklist,materials,
        createdAt:new Date().toISOString(),sourceTaskId:focusCaptureParentTaskId||null
      };
      focusCaptureParentTaskId=null;
      saveCapturedCandidate(candidate);
      showToast(checklist.length?`已保存候选事项，附有 ${checklist.length} 条清单。`:'已保存候选事项。');
    }else if(type==='goal'){
      const stages=collectGoalStages(existingGoal);
      const dueDate=$('#goalDueInput').value;
      const startDate=$('#goalStartInput').value;
      const directionId=$('#goalDirectionInput').value||null;
      if(startDate&&dueDate&&startDate>dueDate){
        showBasicFields('createForm');
        $('#goalDueInput').focus();
        showToast('目标日期不能早于开始日期。');
        return;
      }
      const priority=$('[name=goalPriority]:checked').value;
      const goalType=$('[name=goalType]:checked').value;
      const status=ganttToGoalStatus[$('[name=goalStatus]:checked').value];
      const criteria=$('#goalCriteriaInput').value.trim();
      if(existingGoal){
        const removed=existingGoal.stages.filter(stage=>!stages.some(retained=>retained.id===stage.id));
        if(removed.length){
          if(!confirmStageRemoval(existingGoal,removed))return;
          moveRemovedStageContents(existingGoal,removed,shared);
        }
        if(title!==existingGoal.title&&!goals.some(goal=>goal!==existingGoal&&goal.title===existingGoal.title)){
          for(const task of tasks){
            if(!task.goalId&&(task.goal===existingGoal.title||task.collection===existingGoal.title))task.goalId=existingGoal.id;
            if(task.goalId===existingGoal.id)task.goal=title;
          }
        }
        Object.assign(existingGoal,{title,stages,context:genericContext,dueDate,priority,status,goalType,...shared});
        const query=$('#planningSearch').value.trim();
        if(query&& ![title,genericContext,...shared.tags,...stages.map(stage=>stage.title)].join(' ').toLowerCase().includes(query.toLowerCase())){
          $('#planningSearch').value='';
        }
        saveGoalPlanningFields(existingGoal.id,directionId,startDate,criteria);
        selectedGoalId=existingGoal.id;
        showToast('目标已更新。');
      }else{
        const goal={id:makeId('g'),title,stages,context:genericContext,dueDate,priority,status,goalType,...shared,createdAt:new Date().toISOString()};
        saveGoalPlanningFields(goal.id,directionId,startDate,criteria);
        goals.unshift(goal);selectedGoalId=goal.id;
        showToast('目标已创建。');
      }
    }else if(type==='event'){
      const date=$('#eventDate').value||toISO(selectedDate);
      const startValue=$('#eventTime').value;
      if(!startValue){showToast('请先设置事件开始时间。');$('#eventTime').focus();return;}
      const [h,m]=startValue.split(':').map(Number),start=h*60+m;
      const endValue=$('#eventEndTime').value;
      let duration=30;
      if(endValue){
        const [eh,em]=endValue.split(':').map(Number);
        const end=eh*60+em;
        if(end<=start){showToast('结束时间需要晚于开始时间；如果尚未结束，可以先留空。');$('#eventEndTime').focus();return;}
        duration=end-start;
      }
      const endPending=!endValue;
      plans.push({
        id:makeId('e'),title,date,start,duration,type:'event',done:false,
        endTime:endValue||null,endPending,meta:endPending?'结束时间待补':'日历事件',
        note:genericContext,...shared
      });
      selectedDate=fromISO(date);currentView='day';renderAll();
      showToast(endPending?'日历事件已添加；结束时间可在事件结束后补录。':'日历事件已添加到时间安排。');
    }
    closeModals();
    if(focusTaskId&&$('#focusOverlay').classList.contains('open')){renderFocusContext();persistRingsState();}
    if(type==='goal'){
      viewedStageId=null;
      revealPlanningGoal(goals.find(goal=>goal.id===selectedGoalId));
    }
    if(type==='task'&&activeModulePage==='execution'){
      $$('#executionTabs [data-exec-filter]').forEach(button=>button.classList.toggle('active',button.dataset.execFilter===execFilter));
      renderExecutionPage();
    }
    if(type==='task'&&activeModulePage==='planning')renderPlanningPage();
    if(type==='task'&&activeModulePage==='task-management')renderExecutionPage();
    if(quickCreatedTask)requestQuickStart(quickCreatedTask.id);
    else if(followUpPlan)openPlanModal(followUpPlan.taskId,followUpPlan.defaults);
  });

  $('#planForm').addEventListener('submit',e=>{
    e.preventDefault();
    const id=$('#planTask').value,date=$('#planDate').value,[h,m]=$('#planTime').value.split(':').map(Number);
    const task=executionTask(id);if(!task||!date)return;
    const duration=Number($('#planDuration').value);
    const start=h*60+m;
    if(!Number.isSafeInteger(duration)||duration<1||!Number.isFinite(start))return;
    const collision=hasScheduleCollision(date,start,duration,reschedulingPlanId);
    if(collision&&!confirm('这个时间段已有安排。仍然保留重叠排期吗？'))return;
    if(reschedulingPlanId){
      const plan=plans.find(p=>p.id===reschedulingPlanId);
      if(!plan){reschedulingPlanId=null;return;}
      if(plan.date!==date)delete plan.ganttEndDate;plan.taskId=id;plan.title=executionTitle(task);plan.date=date;plan.start=start;plan.duration=duration;plan.meta=parentOfSubtask(task)?.goal||task.goal;plan.done=!!task.done;
      showToast(`已调整「${task.title}」的执行时间。`);
    }else{
      plans.push({id:makeId('p'),taskId:id,title:executionTitle(task),date,start,duration,type:'task',done:!!task.done,meta:parentOfSubtask(task)?.goal||task.goal});
      showToast(`已安排「${task.title}」。`);
    }
    reschedulingPlanId=null;$('#planTask').disabled=false;
    const fromPlanning=activeModulePage==='planning';
    selectedDate=fromISO(date);currentView='day';closeModals();
    if(activeModulePage==='gantt')refreshPlanningTimeline();
    if(fromPlanning)showModulePage('home');
    renderAll();renderExecutionPage();
    if(fromPlanning)jumpDayAxis(start);
  });

  $('#deletePlanButton').addEventListener('click',()=>{
    if(reschedulingPlanId)openDeleteConfirm('plan',reschedulingPlanId);
  });
  $('#deleteEventButton').addEventListener('click',()=>{
    const id=$('#editingEventId').value;if(id)openDeleteConfirm('event',id);
  });
  $('#deleteConfirmButton').addEventListener('click',()=>{
    if(deleteTarget)performDelete(deleteTarget.type,deleteTarget.id);
    deleteTarget=null;
  });

  $('#eventEndForm').addEventListener('submit',e=>{
    e.preventDefault();
    const id=$('#editingEventId').value;
    const item=plans.find(p=>p.id===id&&p.type==='event');
    const title=$('#eventEditName').value.trim();
    const date=$('#eventEndEditDate').value;
    const startValue=$('#eventEndEditStart').value;
    const endValue=$('#eventEndEditTime').value;
    if(!item||!title||!date||!startValue)return;
    const start=Number(startValue.slice(0,2))*60+Number(startValue.slice(3));
    const end=endValue?Number(endValue.slice(0,2))*60+Number(endValue.slice(3)):null;
    if(end!==null&&end<=start){showToast('结束时间需要晚于开始时间。');$('#eventEndEditTime').focus();return;}
    const shared=eventSharedContext.collect();
    if(shared.issue){showToast(shared.issue);return;}
    const duration=end===null?30:end-start;
    if((date!==item.date||start!==item.start||duration!==item.duration)&&hasScheduleCollision(date,start,duration,id)&&
      !confirm('这个时间段已有安排。仍然保留重叠排期吗？'))return;
    Object.assign(item,{title,date,start,endTime:endValue||null,endPending:end===null,duration,
      meta:end===null?'结束时间待补':'日历事件',note:$('#eventEditNote').value.trim(),...shared});
    closeModals();renderAll();showToast('日历事件已更新。');
  });
  $$('[data-close]').forEach(b=>b.addEventListener('click',closeModals));
  $$('.modal-backdrop').forEach(back=>back.addEventListener('click',e=>{if(e.target===back)closeModals();}));

  let activeModulePage='home';
  function syncSidebarSelection(){
    $$('.sidebar .nav-item').forEach(button=>{
      const selected=button.dataset.page===(activeModulePage==='execution'?'planning':activeModulePage);
      button.classList.toggle('active',selected);
      if(selected)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  }
  function showModulePage(page){
    if(page!==activeModulePage){
      if(activeModulePage==='task-management')closeManagedTaskDetail(false);
      const status=$('#executionStatus');
      if(activeModulePage==='task-management')taskManagementStatus=status.value;
      if(activeModulePage==='execution')executionLibraryStatus=status.value;
      if(page==='task-management')status.value=taskManagementStatus;
      if(page==='execution')status.value=executionLibraryStatus;
    }
    if(page!=='execution')executionDetailTaskId=null;
    if(page!=='gantt')$('#ringsGanttFrame').contentWindow?.closeRingsGanttDialog?.();
    activeModulePage=page;
    showPage(page);
    syncSidebarSelection();
    if(page==='candidate')renderCandidatePage();
    if(['execution','planning','task-management','gantt'].includes(page)){
      const view=page==='planning'?'list':page==='gantt'?'gantt':'library';
      updatePlanningView(view);
      if(view==='gantt'){
        renderPlanningDirections();
        refreshPlanningTimeline();
      }else if(view==='list')renderPlanningPage();
      else renderExecutionPage();
    }
    if(page==='review')renderReviewPage();
    if(page==='statistics')renderStatisticsPage();
    if(page==='development')renderDevelopmentMap();
    if(page==='trash')renderWorkspaceTrash();
    if(page==='pinned'){
      renderPinnedItems();
      $('#pinnedStageHeading').focus({preventScroll:true});
    }
    if(page==='settings'&&!$('#settings-panel-tags').hidden)renderTagLibrary();
  }
  let selectedExecutionId='t1';
  let executionDetailTaskId=null;
  let taskManagementStatus='any',executionLibraryStatus='active';
  let managedDetailOpen=false;
  const managedTaskBranchState=new Map();
  function taskCompletionAction(task){
    const status=taskStatus(task);
    if(['cancelled','abandoned','archived'].includes(status))return '';
    return `<button type="button" data-toggle-task="${escapeHTML(task.id)}">${status==='completed'?'恢复未完成':'标记完成'}</button>`;
  }
  function renderTaskSubtasks(parent) {
    const subtasks=taskSubtasks(parent);
    if(!subtasks.length)return '<div class="detail-section"><div class="detail-section-label">子任务</div><div class="detail-section-content">将任务拆解为可执行的小步骤。</div></div>';
    const closed=['completed','archived','cancelled','abandoned'].includes(taskStatus(parent));
    return `<section class="detail-section"><div class="detail-section-label">子任务 · ${subtasks.filter(task=>task.done).length}/${subtasks.length} 已完成</div>
      ${subtasks.map((task,index)=>{
        const active=activeExecutionSession(task),plan=latestTaskPlan(task,closed);
        const sessions=task.executionSessions||[];
        const last=sessions.at(-1);
        const stamp=value=>new Date(value).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
        const history=last?.closedAt?`${stamp(last.startedAt)}–${stamp(last.closedAt)} · 累计 ${formatDurationMinutes(taskActualMinutes(task))}`:'';
        const id=escapeHTML(task.id);
        const status=active?workStatusChip('in_progress','执行中'):taskStatusChip(task);
        return `<article class="execution-subtask" data-subtask-id="${id}" tabindex="-1">
          <div class="execution-subtask-head"><strong>${index+1}. ${escapeHTML(task.title)}</strong>${status}</div>
          ${plan?`<small>计划 ${escapeHTML(plan.date)} ${minutesText(plan.start)}–${minutesText((plan.start+plan.duration)%1440)}${plan.start+plan.duration>=1440?' · 跨日':''}${plan.status==='cancelled'?' · 已取消':''}</small>`:''}
          ${active?`<small>${stamp(active.startedAt)} 开始</small>`:history?`<small>${history}</small>`:''}
          <div class="execution-subtask-actions">
            ${!closed&&!task.done?taskScheduleButton(task):''}
            ${taskPinButton(task)}
            <button type="button" data-show-task-detail="${id}">查看详情</button>
            ${taskCompletionAction(task)}
            <button type="button" class="danger" data-delete-task="${id}">删除</button>
          </div>
        </article>`;
      }).join('')}
    </section>`;
  }
  function showExecutionTask(task){
    if(!task)return;
    executionDetailTaskId=task.id;
    showModulePage('execution');
    $('#planningPage').scrollTop=0;
    $('#executionDetailPane').focus({preventScroll:true});
  }
  function executionDetailGoal(){
    const task=executionTask(executionDetailTaskId);
    return task?taskPlacement(task).goal:null;
  }
  $('#executionDetailBack').addEventListener('click',()=>{
    const goal=executionDetailGoal();
    if(!goal){setPlanningView('library');return;}
    planningView='list';
    revealPlanningGoal(goal);
    $('#planningPage').scrollTop=0;
  });
  function actualTaskTimes(task){
    let start=null,end=null;
    for(const session of task.executionSessions||[]){
      if(session.timeAccuracy==='unknown')continue;
      const from=Date.parse(session.startedAt);
      const to=Date.parse(session.endedAt||session.closedAt);
      if(Number.isFinite(from))start=start===null?from:Math.min(start,from);
      if(Number.isFinite(to))end=end===null?to:Math.max(end,to);
    }
    return {start,end};
  }
  function renderExecutionDetail(id){
    const task=executionTask(id), habit=habits.find(x=>x.id===id);
    const pane=$('#executionDetailPane');
    if(!task&&!habit){pane.innerHTML='<div class="detail-empty"><span class="detail-empty-icon">✓</span><strong>选择一项执行事项</strong><p>查看任务属性、执行状态、时间记录或习惯记录。</p></div>';return;}
    if(task){
      ensureTaskExecutionModel(task);
      const {goal:linkedGoal,stage:linkedStage}=taskPlacement(task);
      const parent=parentOfSubtask(task);
      const times=actualTaskTimes(task);
      const completion=taskCompletionTime(task);
      const st=taskStatus(task), plansForTask=taskPlanList(task);
      const canFocus=!['completed','cancelled','abandoned','archived'].includes(st);
      const actual=taskActualMinutes(task), outcome=timingOutcomeLabel(task);
      const sessionRows=[...(task.executionSessions||[])].reverse().map(session=>{
        const start=session.timeAccuracy!=='unknown'&&session.startedAt?new Date(session.startedAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'时间未记录';
        const endAt=session.endedAt||session.closedAt;
        const end=endAt?(session.timeAccuracy==='unknown'?'已结束':new Date(endAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})):'未结束';
        const dur=session.actualDurationMin!=null?formatDurationMinutes(session.actualDurationMin):'未确认';
        const acc=session.timeAccuracy==='approx'?'约':session.timeAccuracy==='unknown'?'不记录':'精确';
        return `<div class="session-row"><span>${start} → ${end} · ${acc}</span><strong>${dur}</strong></div>`;
      }).join('');
      const planRows=plansForTask.map(p=>`<div class="detail-log-row"><span>${escapeHTML(p.date)} · ${minutesText(p.start)} — ${minutesText(p.start+p.duration)} · ${p.duration} 分钟${p.status==='cancelled'?' · 已取消':''}</span></div>`).join('');
      pane.innerHTML=`<div class="detail-eyebrow">TASK DETAIL</div>
        <div class="execution-detail-heading"><div class="detail-title" tabindex="-1">${escapeHTML(task.title)}</div>${canFocus&&!parent?`<button type="button" class="secondary-button" data-cancel-task="${task.id}">取消任务</button>`:''}</div>
        <div class="detail-meta">${taskStatusChip(task)}<span class="module-pill">${parent?'子任务':'普通任务'}</span><span class="module-pill">优先级 ${escapeHTML(task.priority||'medium')}</span>${taskTimeChip(task)}</div>
        ${linkedGoal?`<div class="detail-section"><div class="detail-section-label">规划归属</div><div class="detail-section-content">${escapeHTML(linkedGoal.title)}${linkedStage?` › ${escapeHTML(linkedStage.title)}`:''}</div></div>`:''}
        ${parent?`<button type="button" class="text-action" data-show-task-detail="${escapeHTML(parent.id)}">查看父任务</button>`:renderTaskSubtasks(task)}
        <div class="detail-section"><div class="detail-section-label">任务说明</div><div class="detail-section-content">${escapeHTML(task.note||'还没有填写任务说明。')}</div></div>${renderRecordContextSummary(task)}
        <div class="detail-section"><div class="detail-section-label">执行状态</div><div class="detail-section-content">${escapeHTML(taskDisplayLabel(taskDisplayState(task)))}${task.statusReason?` · ${escapeHTML(task.statusReason)}`:''}<br>${taskOverdue(task)?'计划结束时间已过去，但这不代表任务自动失败；完成时可按实际情况确认。':st==='completed'?`已完成 · ${outcome}`:st==='cancelled'?'执行记录已保留，可重新激活任务。':'任务仍可继续执行或调整安排。'}</div></div>
        <div class="detail-section"><div class="detail-section-label">时间记录</div>
          <div class="detail-time-summary">
            <div class="detail-time-box"><strong>预计 ${formatDurationMinutes(task.estimate||45)}</strong><span>计划时长</span></div>
            <div class="detail-time-box"><strong>${actual?formatDurationMinutes(actual):'未记录'}</strong><span>累计实际执行</span></div>
          </div>
          <div class="detail-section-content">首次实际开始：${formatTaskTime(times.start)}<br>最近实际结束：${formatTaskTime(times.end)}${completion!==null?`<br>标记完成：${formatTaskTime(completion)}`:''}</div>
        </div>
        <div class="detail-section"><div class="detail-section-label">时间安排 · ${plansForTask.length} 项</div>${planRows||'<div class="detail-section-content">尚未安排时间，可从未安排任务池排期。</div>'}</div>
        <div class="detail-section"><div class="detail-section-label">执行记录</div>${sessionRows||'<div class="detail-section-content">进入专注页后会形成执行片段；时间可以选择精确、大概或不记录。</div>'}</div>
        <div class="detail-actions">
          ${canFocus?taskScheduleButton(task):''}
          ${taskCompletionAction(task)}
          ${!parent&&['cancelled','abandoned','blocked'].includes(st)?`<button data-reactivate-task="${task.id}">${st==='blocked'?'解除阻塞':'重新激活'}</button>`:''}
          ${task.sourceCandidateId?`<button data-view-source-candidate="${escapeHTML(task.sourceCandidateId)}">查看来源候选事项</button>`:''}
          ${taskPinButton(task)}
          <button data-detail-edit-task="${task.id}">拆解 / 编辑</button>
          ${parent?'':`<button data-archive-workspace-task="${task.id}">${st==='archived'?'取消归档':'归档任务'}</button>`}
          <button class="danger" data-delete-task="${task.id}">删除</button>
        </div>`;
      mountRecordContextSummary(pane,task);
    }else{
      const pct=Math.min(100,Math.round((Number(habit.actual||0)/Math.max(.1,Number(habit.target)||1))*100));
      const history=habit.history||[];
      pane.innerHTML=`<div class="detail-eyebrow">HABIT DETAIL</div><div class="detail-title">${escapeHTML(habit.title)}</div><div class="detail-meta"><span class="module-pill">习惯</span><span class="module-pill">${escapeHTML(habit.frequency||'每天')}</span><span class="task-status-chip task-status-${habit.status==='archived'?'cancelled':'in_progress'}">${habit.status==='archived'?'已停用':'进行中'}</span></div>
      <div class="detail-section"><div class="detail-section-label">今日完成量</div><div style="font-size:24px;font-weight:700;color:#47694f">${habit.actual||0}<span style="font-size:var(--text-control);color:#89958c"> / ${habit.target} ${escapeHTML(habit.unit)}</span></div><div class="detail-progress"><span style="width:${pct}%"></span></div><div class="detail-section-content">${pct}% · ${pct>=100?'已达到今日目标':'继续积累，完成今日目标'}</div></div>
      <div class="detail-section"><div class="detail-section-label">重复规则</div><div class="detail-section-content">${escapeHTML(habit.frequency||'每天')} · 目标 ${habit.target} ${escapeHTML(habit.unit)}</div></div>
      <div class="detail-section"><div class="detail-section-label">行为步骤</div>${(habit.steps||[]).length?habit.steps.map((x,i)=>`<div class="detail-log-row"><span>${i+1}. ${escapeHTML(x)}</span><span>›</span></div>`).join(''):'<div class="detail-section-content">尚未添加行为步骤。</div>'}</div>
      <div class="detail-section"><div class="detail-section-label">最近记录</div>${history.slice(-5).reverse().map(x=>`<div class="detail-log-row"><span>${escapeHTML(x.date||'')}</span><strong>${x.value} ${escapeHTML(habit.unit)}</strong></div>`).join('')||'<div class="detail-section-content">还没有历史记录。</div>'}</div>
      ${renderRecordContextSummary(habit)}
      <div class="detail-actions"><button class="primary" data-schedule-habit="${habit.id}">去调度</button><button data-edit-habit="${habit.id}">编辑习惯</button><button class="danger" data-delete-habit="${habit.id}">删除习惯</button></div>`;
      mountRecordContextSummary(pane,habit);
    }
  }
  function taskIsScheduled(t){return plans.some(p=>p.taskId===t.id&&p.status!=='cancelled');}

  let focusTaskId=null,focusSessionId=null,focusTimerHandle=null,focusAccuracy='exact';
  let focusCreateParentTaskId=null,focusCaptureParentTaskId=null,focusHandoffTaskIds=[],focusHandoffSelectedId=null,focusHandoffParentTaskId=null;
  function getFocusTask(){return tasks.find(t=>t.id===focusTaskId)||null;}
  function closeFocus(persist=true){
    if(focusTimerHandle){clearInterval(focusTimerHandle);focusTimerHandle=null;}
    dialogs.close($('#focusOverlay'));
    if(persist)persistRingsState();
    focusTaskId=null;focusSessionId=null;
  }
  function focusActiveSession(task){
    return (task?.executionSessions||[]).find(s=>s.id===focusSessionId&&!s.closedAt&&!s.endedAt)||null;
  }
  function focusSessionElapsed(session){
    if(!session?.startedAt)return 0;
    const end=session.endedAt?new Date(session.endedAt):session.closedAt?new Date(session.closedAt):new Date();
    return Math.max(0,(end-new Date(session.startedAt))/1000);
  }
  function focusTimerText(seconds){
    const total=Math.max(0,Math.floor(seconds)),m=Math.floor(total/60),s=total%60;
    if(m<60)return `${m}m ${pad(s)}s`;
    const h=Math.floor(m/60),mm=m%60;return `${h}h ${pad(mm)}m`;
  }
  function renderFocusContext(){
    const task=getFocusTask();if(!task)return;
    ensureTaskExecutionModel(task);
    $('#focusTaskTitle').textContent=task.title;
    $('#focusContextTask').textContent=task.title;
    $('#focusContextTaskNote').textContent=task.note||'暂无任务上下文。';
    const st=taskStatus(task);
    $('#focusStatusNote').textContent=TASK_STATUS_LABELS[st]||'进行中';
    $('#focusTaskMeta').innerHTML=`${taskStatusChip(task)}<span class="module-pill">${escapeHTML(task.goal||task.collection||'未分类')}</span><span class="module-pill">预计 ${formatDurationMinutes(task.estimate||45)}</span>${taskTimeChip(task)}`;
    const linkedCandidates=candidates.filter(c=>c.sourceTaskId===task.id&&c.status!=='已归档');
    const related=[
      task.goal?`目标：${task.goal}`:'',
      task.deadline?`截止：${task.deadline}`:'',
      task.source?`来源：${task.source}`:'',
      task.createdFromTaskId?`来自任务：${tasks.find(x=>x.id===task.createdFromTaskId)?.title||'已删除的来源任务'}`:'',
      task.subtasks?.length?`子任务：${task.subtasks.length} 项`:'',
      linkedCandidates.length?`执行中捕捉：${linkedCandidates.map(c=>c.title).join('、')}`:''
    ].filter(Boolean);
    $('#focusRelatedContext').textContent=related.length?related.join('\n'):'暂无关联上下文。';
    task.continuationTaskIds=Array.isArray(task.continuationTaskIds)?task.continuationTaskIds:[];
    const eligible=t=>t&&t.id!==task.id&&!['completed','cancelled','abandoned'].includes(taskStatus(t));
    const queued=task.continuationTaskIds.map(id=>tasks.find(t=>t.id===id)).filter(eligible);
    task.continuationTaskIds=queued.map(t=>t.id);
    $('#focusQueueCount').textContent=`${queued.length} 项`;
    $('#focusAutoContinue').checked=!!task.autoContinue;
    $('#focusCandidateTasks').innerHTML=queued.length?queued.map((t,i)=>`<div class="focus-task-item"><div><strong>${i+1}. ${escapeHTML(t.title)}</strong><small>${TASK_STATUS_LABELS[taskStatus(t)]} · ${escapeHTML(t.goal||t.collection||'未分类')} · ${t.estimate||45} 分钟</small></div><div class="focus-item-actions"><button type="button" data-focus-open-next="${t.id}">开始</button><button type="button" data-focus-queue-remove="${t.id}" aria-label="移除接续任务 ${escapeHTML(t.title)}">移除</button></div></div>`).join(''):'<div class="context-copy">接续队列为空。可以从下方添加任务。</div>';
    const available=tasks.filter(t=>eligible(t)&&!taskIsScheduled(t)&&!task.continuationTaskIds.includes(t.id)).slice(0,6);
    $('#focusAvailableTasks').innerHTML=available.length?available.map(t=>`<div class="focus-task-item"><div><strong>${escapeHTML(t.title)}</strong><small>${TASK_STATUS_LABELS[taskStatus(t)]} · ${escapeHTML(t.goal||t.collection||'未分类')} · ${t.estimate||45} 分钟</small></div><button type="button" data-focus-queue-add="${t.id}">加入</button></div>`).join(''):'<div class="context-copy">暂无其他未安排任务。</div>';
    const materials=task.materials||[];
    $('#focusMaterials').textContent=materials.length?materials.map(m=>m.name||m.url||m.path||'资料').join('\n'):'暂无关联资料。';
    const thoughts=(task.thoughts||[]).slice(-3).reverse();
    $('#focusRecentThoughts').innerHTML=thoughts.length?thoughts.map(x=>`<div style="padding:5px 0;border-top:1px solid #f0f2ee">${escapeHTML(x.text)}<span style="display:block;font-size:var(--text-caption);color:#a1aaa3;margin-top:2px">${new Date(x.createdAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</span></div>`).join(''):'暂无即时记录。';
    const session=focusActiveSession(task);
    $('#focusPauseButton').textContent=session?'中断专注':'继续专注';
    $('#focusCompleteButton').disabled=!session;
    $('#focusBlockedButton').disabled=!session;
    $('#focusCancelButton').disabled=!session;
    $('#focusAbandonButton').disabled=!session;
    $$('#focusOverlay [data-focus-accuracy]').forEach(b=>b.classList.toggle('active',b.dataset.focusAccuracy===focusAccuracy));
    const p=latestTaskPlan(task);
    $('#focusTimingHint').textContent=p
      ?`计划 ${p.date} ${minutesText(p.start)} — ${minutesText(p.start+p.duration)}；计划只作为参考，实际结束可提前、按时或超时。后续安排不会自动平移。`
      :'当前任务尚未安排具体时间；专注记录将作为实际执行时间。';
  }
  function updateFocusTimer(){
    const task=getFocusTask(),session=task&&focusActiveSession(task);
    if(!session){$('#focusTimer').textContent='—';$('#focusTimer').classList.add('paused');return;}
    $('#focusTimer').textContent=focusTimerText(focusSessionElapsed(session));
    $('#focusTimer').classList.remove('paused');
  }
  function openFocus(taskId,planId=null){
    const task=tasks.find(t=>t.id===taskId);if(!task)return;
    if(task.reviewOccurrence){openScheduledReview(task);return;}
    ensureTaskExecutionModel(task);
    if(['completed','cancelled','abandoned'].includes(taskStatus(task))){showToast('当前任务已结束，请先重新激活。');return;}
    focusTaskId=taskId;focusAccuracy='exact';
    let session=(task.executionSessions||[]).find(x=>!x.endedAt&&!x.closedAt);
    if(!session){
      session={id:makeId('s'),planId:planId||latestTaskPlan(task)?.id||null,startedAt:new Date().toISOString(),endedAt:null,closedAt:null,timeAccuracy:'exact'};
      task.executionSessions.push(session);
      task.actualEndAt=null;
    }else if(planId)session.planId=planId;
    focusSessionId=session.id;
    setTaskStatus(task,'in_progress');
    dialogs.open($('#focusOverlay'));
    $('#focusSide').classList.add('open');
    renderFocusContext();updateFocusTimer();
    if(focusTimerHandle)clearInterval(focusTimerHandle);
    focusTimerHandle=setInterval(updateFocusTimer,1000);
    persistRingsState();
  }
  function eligibleContinuationIds(task){
    if(!task)return [];
    task.continuationTaskIds=Array.isArray(task.continuationTaskIds)?task.continuationTaskIds:[];
    return task.continuationTaskIds.filter(id=>{const t=tasks.find(x=>x.id===id);return t&&t.id!==task.id&&!['completed','cancelled','abandoned'].includes(taskStatus(t));});
  }
  function openFocusHandoff(completedTask,ids){
    focusHandoffTaskIds=ids.slice();focusHandoffSelectedId=ids[0]||null;focusHandoffParentTaskId=completedTask.id;
    $('#focusHandoffCompletedTitle').textContent=completedTask.title;
    $('#focusHandoffCompletedMeta').textContent=`已完成 · ${timingOutcomeLabel(completedTask)} · 接续队列 ${ids.length} 项`;
    $('#focusHandoffList').innerHTML=ids.map((id,i)=>{const t=tasks.find(x=>x.id===id);return t?`<label class="focus-handoff-option ${i===0?'selected':''}"><input type="radio" name="focusHandoffChoice" value="${id}" ${i===0?'checked':''}><span><strong>${i+1}. ${escapeHTML(t.title)}</strong><small>${TASK_STATUS_LABELS[taskStatus(t)]} · ${t.estimate||45} 分钟 · ${escapeHTML(t.goal||t.collection||'未分类')}</small></span></label>`:''}).join('');
    $('#focusHandoffStart').disabled=!focusHandoffSelectedId;
    dialogs.open($('#focusHandoffBackdrop'));
  }
  function closeFocusHandoff(){ dialogs.close($('#focusHandoffBackdrop'));focusHandoffSelectedId=null;focusHandoffParentTaskId=null; }
  function finishFocusSession(finalStatus=null,reason=''){
    const task=getFocusTask();if(!task)return;
    if(finalStatus&&hasActiveSubtasks(task)){showToast('请先结束正在执行的子任务。');return;}
    const completedTaskId=task.id;
    const session=focusActiveSession(task);
    if(session){
      session.timeAccuracy=focusAccuracy;
      const closedAt=new Date().toISOString();
      if(focusAccuracy!=='unknown'){
        session.endedAt=finalStatus?closedAt:null;
        session.actualDurationMin=Math.round(focusSessionElapsed({...session,endedAt:closedAt})/60*10)/10;
      }else{
        session.endedAt=null;
        session.actualDurationMin=null;
      }
      session.closedAt=closedAt;
    }
    if(focusAccuracy!=='unknown'&&session){
      if(finalStatus)task.actualEndAt=session.closedAt;
      if(!task.actualStartAt)task.actualStartAt=session.startedAt;
    }
    if(finalStatus){
      setTaskStatus(task,finalStatus,reason);
      task.executionSessions=(task.executionSessions||[]).map(x=>x.id===session?.id?{...x,endedAt:x.endedAt}:x);
      if(finalStatus!=='cancelled')taskPlanList(task).forEach(p=>{
        p.done=finalStatus==='completed';
        if(['abandoned','blocked'].includes(finalStatus))p.status=finalStatus;
      });
    }
    const duration=session&&focusAccuracy!=='unknown'?formatDurationMinutes(session.actualDurationMin):'时间未记录';
    const outcome=finalStatus==='completed'?timingOutcomeLabel(task):'';
    const queued=finalStatus==='completed'?eligibleContinuationIds(task):[];
    const autoContinue=!!task.autoContinue;
    closeFocus(false);renderAll();renderExecutionPage();persistRingsState();
    if(finalStatus==='completed'){
      if(queued.length&&autoContinue){
        const nextId=queued[0];task.continuationTaskIds=queued.slice(1);persistRingsState();
        showToast(`任务已完成 · ${duration} · 正在接续下一项`);
        openFocus(nextId);
      }else if(queued.length){
        showToast(`任务已完成 · ${duration} · 可以选择接续下一项`);
        openFocusHandoff(task,queued);
      }else showToast(`任务已完成 · ${duration}${outcome!=='时间未确认'?` · ${outcome}`:''}`);
    }else if(finalStatus==='blocked')showToast('任务已标记为阻塞；不会自动接续，后续安排未移动。');
    else if(finalStatus==='cancelled')showToast('任务已取消；不会自动接续，后续安排未移动。');
    else if(finalStatus==='abandoned')showToast('任务已废弃；不会自动接续，原计划保留为历史记录。');
    else showToast('已中断专注，当前片段已保存。稍后可继续。');
  }
  function pauseFocus(){
    const task=getFocusTask();if(!task)return;
    finishFocusSession(null);
  }
  function openDeleteConfirm(type,id){
    let title='确认删除',body='';
    if(type==='task'){
      const task=executionTask(id);
      if(!task||!canDeleteTask(task))return;
      title=`删除${task.parentTaskId?'子任务':'任务'}「${task.title}」`;
      body=task.parentTaskId?'当前子任务及其排期和执行记录会保存在回收站。'
        :'任务及其所有子任务、排期和执行记录会保存在回收站。';
    }else if(type==='candidate'){
      const c=candidates.find(x=>x.id===id);title=`删除候选事项「${c?.title||'未命名事项'}」`;body='<strong>只删除这条候选事项。</strong><br>如果它此前已经转为任务或目标，已转化的数据不会被删除。';
    }else if(type==='goal'){
      const g=goals.find(x=>x.id===id),linked=tasks.filter(t=>t.goalId===id||t.goal===g?.title).length;title=`删除目标「${g?.title||'未命名目标'}」`;body=`<strong>将删除目标及其子阶段。</strong><br>${linked?`${linked} 个关联任务不会删除，只会解除目标关联。`:'没有关联任务。'}`;
    }else if(type==='habit'){
      const h=habits.find(x=>x.id===id);title=`删除习惯「${h?.title||'未命名习惯'}」`;body='<strong>将删除习惯及其历史量词记录。</strong><br>不会创建或删除普通任务。';
    }else if(type==='plan'){
      const pl=plans.find(x=>x.id===id);title=`取消安排「${pl?.title||'时间安排'}」`;body='<strong>只删除时间安排。</strong><br>任务仍可在执行规划中查看并重新排期。';
    }else if(type==='event'){
      const pl=plans.find(x=>x.id===id);title=`删除日历事件「${pl?.title||'日历事件'}」`;body='<strong>只删除这条日历事件。</strong><br>不会影响普通任务、目标或候选事项。';
    }
    const recyclable=['task','candidate','goal','habit','event'].includes(type);
    $('#deleteConfirmSubtitle').textContent=recyclable?'此记录将移入回收站，可从设置恢复。':'此操作只取消计划。';
    if(recyclable&&type!=='task')body='原记录及其关联数据会保存在回收站。';
    deleteTarget={type,id};
    $('#deleteConfirmTitle').textContent=title;$('#deleteConfirmBody').innerHTML=body;dialogs.open($('#deleteConfirmBackdrop'));
  }
  let deleteTarget=null;
  function performDelete(type,id){
    if(['task','candidate','goal','habit','event'].includes(type)){
      if(!moveWorkspaceToTrash(type,id)){closeModals();return;}
      if(type==='task'&&executionDetailTaskId===id){
        executionDetailTaskId=null;
        updatePlanningView('library');
      }
      refreshWorkspaceAfterChange();
      closeModals();
      showToast('已移入回收站');
      return;
    }
    if(type==='plan')plans=plans.filter(p=>p.id!==id);
    persistRingsState();closeModals();
    renderAll();renderExecutionPage();renderCandidatePage();renderPlanningPage();
    showToast(type==='plan'?'已取消时间安排。':type==='event'?'日历事件已删除。':'已删除。');
  }

  function fillTaskFilter(select,options){
    const previous=select.value;
    select.replaceChildren(...options.map(([value,label])=>new Option(label,value)));
    if(options.some(([value])=>value===previous))select.value=previous;
  }
  function renderTaskManagement(){
    const allTasks=allExecutionTasks();
    const placement=$('#taskManagementPlacement'),tag=$('#taskManagementTag');
    const placements=goals.flatMap(goal=>[
      [`goal:${goal.id}`,goal.title],
      ...goal.stages.map(stage=>[`stage:${JSON.stringify([goal.id,stage.id])}`,`${goal.title} › ${stage.title}`])
    ]);
    fillTaskFilter(placement,[['','全部归属'],['unassigned','未归属'],...placements]);
    const tags=uniqueTags(allTasks.flatMap(effectiveTaskTags)).sort((a,b)=>a.localeCompare(b,'zh-CN'));
    fillTaskFilter(tag,[['','全部标签'],...tags.map(name=>[tagKey(name),name])]);
    const query=$('#executionSearch').value.trim().toLowerCase();
    const status=$('#executionStatus').value;
    const matches=task=>{
      const {goal,stage}=taskPlacement(task);
      const scope=placement.value;
      if(scope==='unassigned'&&goal)return false;
      if(scope.startsWith('goal:')&&scope!==`goal:${goal?.id}`)return false;
      if(scope.startsWith('stage:')&&scope!==`stage:${JSON.stringify([goal?.id,stage?.id])}`)return false;
      const labels=effectiveTaskTags(task);
      return taskStateFilterMatch(task,status)&&(!tag.value||labels.some(name=>tagKey(name)===tag.value))
        &&(!query||[task.title,task.note,goal?.title,stage?.title,...labels].join(' ').toLowerCase().includes(query));
    };
    const matching=allTasks.filter(matches);
    const expandCompleted=Boolean(query||status==='completed');
    const expandMatches=Boolean(expandCompleted||placement.value||tag.value);
    $('#executionListTitle').textContent='任务列表';
    $('#executionListHint').textContent=`${matching.length} 项符合条件`;
    $('#executionList').innerHTML=matching.length?`<div class="managed-task-tree">
      <div class="managed-tree-columns" aria-hidden="true"><span>任务与归属</span><span>状态</span><span>计划起止</span><span>实际开始</span><span>实际结束</span></div>
      ${renderManagedTaskTree(matching,expandMatches,expandCompleted)}
    </div>`:'<div class="empty-pool">没有符合筛选条件的任务。</div>';
    if(!executionTask(selectedExecutionId))closeManagedTaskDetail(false);
    markManagedTaskSelection();
  }
  function closeManagedTaskDetail(restoreFocus=true){
    managedDetailOpen=false;
    $('#executionDetailPane').hidden=true;
    if(restoreFocus){
      const matches=$$('#executionList [data-open-linked-task]').filter(button=>
        button.dataset.openLinkedTask===selectedExecutionId&&!button.closest('[hidden]'));
      (matches.find(button=>!button.closest('.is-context'))||matches[0]||$('#executionSearch')).focus();
    }
  }
  function markManagedTaskSelection(){
    $$('#executionList [data-open-linked-task]').forEach(button=>{
      const selected=managedDetailOpen&&button.dataset.openLinkedTask===selectedExecutionId;
      const row=button.closest('.planning-task-row');
      button.setAttribute('aria-current',String(selected&&!row.classList.contains('is-context')));
      row.classList.toggle('selected',selected);
    });
    const pane=$('#executionDetailPane');
    pane.hidden=!managedDetailOpen;
    if(!managedDetailOpen)return;
    renderExecutionDetail(selectedExecutionId);
    pane.insertAdjacentHTML('afterbegin','<div class="managed-drawer-toolbar"><button type="button" class="secondary-button" data-close-managed-task>关闭详情</button></div>');
    const task=executionTask(selectedExecutionId);
    const actions=task&&$('.detail-actions',pane);
    if(actions)actions.insertAdjacentHTML('afterbegin',taskQuickActions(task));
  }
  function renderExecutionPage(){
    persistRingsState();
    updateWorkspaceSummary();
    if(activeModulePage==='task-management'){renderTaskManagement();return;}
    if(executionDetailTaskId&&activeModulePage==='execution'){
      $('#executionDetailBack').textContent=executionDetailGoal()?'‹ 返回所属目标':'‹ 返回未归属与习惯';
      renderExecutionDetail(executionDetailTaskId);
      return;
    }
    $$('#executionTabs [data-exec-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.execFilter===execFilter)));
    const statusSelect=$('#executionStatus'),status=statusSelect.value;
    if(Object.hasOwn(TASK_STATUS_ICONS,status))statusSelect.dataset.workState=status;
    else delete statusSelect.dataset.workState;
    const query=($('#executionSearch').value||'').toLowerCase();
    const goalIds=new Set(goals.map(goal=>goal.id));
    const unassignedTasks=tasks.filter(task=>!goalIds.has(taskGoalId(task)));
    const taskRows=unassignedTasks.filter(t=>(!query||`${t.title} ${t.note||''} ${(t.tags||[]).join(' ')}`.toLowerCase().includes(query))&&taskStateFilterMatch(t,status));
    const sortMode=$('#executionSort')?.value||'manual';
    taskRows.sort((a,b)=>sortMode==='title'?a.title.localeCompare(b.title,'zh-CN'):sortMode==='priority'?({high:0,medium:1,low:2}[a.priority]??3)-({high:0,medium:1,low:2}[b.priority]??3):sortMode==='deadline'?String(a.deadline||'').localeCompare(String(b.deadline||'')):0);
    const habitRows=habits.filter(h=>(!query||`${h.title} ${h.description||''}`.toLowerCase().includes(query))&&(status==='all'||status==='active'||status==='in_progress'||status==='done'||status==='completed'));
    const doneTasks=unassignedTasks.filter(t=>taskStatus(t)==='completed').length;
    const inProgress=unassignedTasks.filter(t=>taskDisplayState(t)==='in_progress').length;
    const unscheduled=unassignedTasks.filter(t=>['not_started','in_progress','blocked'].includes(taskStatus(t))&&!taskIsScheduled(t)&&!activeExecutionSession(t)).length;
    const overdue=unassignedTasks.filter(t=>taskOverdue(t)).length;
    const habitsDone=habits.filter(h=>Number(h.actual||0)>=Number(h.target||1)).length;
    const selectedIsHabit=habits.some(h=>h.id===selectedExecutionId);
    const selectedIsTask=tasks.some(t=>t.id===selectedExecutionId);
    if(execFilter==='habit'&&(!selectedIsHabit||!habitRows.some(h=>h.id===selectedExecutionId)))selectedExecutionId=habitRows[0]?.id||null;
    else if(execFilter==='task'&&(!selectedIsTask||!taskRows.some(t=>t.id===selectedExecutionId)))selectedExecutionId=taskRows[0]?.id||null;
    else if(execFilter==='all'&&!taskRows.some(task=>task.id===selectedExecutionId)&&!habitRows.some(habit=>habit.id===selectedExecutionId))selectedExecutionId=taskRows[0]?.id||habitRows[0]?.id||null;
    $('#executionOverview').innerHTML=`<div class="exec-kpi" data-card-tone="blue"><div class="exec-kpi-label">未归属任务</div><div class="exec-kpi-value">${unassignedTasks.length}</div><div class="exec-kpi-note">${doneTasks} 项已完成</div></div><div class="exec-kpi" data-card-tone="green"><div class="exec-kpi-label">进行中</div><div class="exec-kpi-value">${inProgress}</div><div class="exec-kpi-note">当前正在执行</div></div><div class="exec-kpi" data-card-tone="neutral"><div class="exec-kpi-label">未安排</div><div class="exec-kpi-value">${unscheduled}</div><div class="exec-kpi-note">等待进入调度</div></div><div class="exec-kpi" data-card-tone="${overdue?'amber':'neutral'}"><div class="exec-kpi-label">计划超时</div><div class="exec-kpi-value">${overdue}</div><div class="exec-kpi-note">仅提示，不自动判定失败</div></div><div class="exec-kpi" data-card-tone="violet"><div class="exec-kpi-label">习惯</div><div class="exec-kpi-value">${habitsDone} / ${habits.length}</div><div class="exec-kpi-note">今日量词达标</div></div>`;
    let html='';
    if(execFilter==='all'||execFilter==='task'){
      html+=`<div class="exec-section-heading">未归属任务 <span>${taskRows.length} 项</span></div>`;
      html+=taskRows.length?taskRows.map(t=>{
        const st=taskStatus(t), overdueNow=taskOverdue(t);
        const actionable=!['completed','cancelled','abandoned','archived'].includes(st);
        return `<article class="module-item ${selectedExecutionId===t.id?'selected':''} ${overdueNow?'is-overdue':''}" data-task-state="${taskDisplayState(t)}" data-select-execution="${t.id}">
          <div class="module-item-main"><div class="module-item-title">${escapeHTML(t.title)} ${taskStatusChip(t)}</div>
          <div class="module-item-desc">${escapeHTML(t.note||'暂无说明')}</div>
          <div class="module-item-meta"><span>优先级 ${escapeHTML(t.priority||'medium')}</span><span>预计 ${t.estimate||45} 分钟</span><span>截止 ${escapeHTML(t.deadline||'未设置')}</span>${taskTimeChip(t)}</div>${renderBusinessTags(t.tags)}</div>
          <div class="module-actions">${actionable?taskScheduleButton(t):''}${taskPinButton(t)}<button data-edit-exec-task="${t.id}">拆解 / 编辑</button>${actionable||st==='completed'?`<button class="${st==='completed'?'':'danger'}" data-toggle-task="${t.id}">${st==='completed'?'恢复':'完成'}</button>`:''}${st==='cancelled'?`<button data-reactivate-task="${t.id}">重新激活</button>`:''}</div>
        </article>`;
      }).join(''):'<div class="empty-pool">当前没有符合条件的未归属任务。</div>';
    }
    if(execFilter==='all'||execFilter==='habit'){
      html+=`<div class="exec-section-heading" style="margin-top:12px">习惯 <span>${habitRows.length} 项 · 按周期与量词记录</span></div>`;
      html+=habitRows.length?`<div class="habit-grid">${habitRows.map(h=>{const pct=Math.min(100,Math.round((Number(h.actual||0)/Math.max(.1,Number(h.target)||1))*100));return `<article class="habit-card ${selectedExecutionId===h.id?'selected':''}" data-select-execution="${h.id}"><div class="habit-card-top"><span class="habit-card-title">${escapeHTML(h.title)}</span><span class="habit-card-frequency">${escapeHTML(h.frequency||'每天')}</span></div><div class="habit-card-progress"><span style="width:${pct}%"></span></div><div class="habit-card-quantity">${h.actual||0} / ${h.target} ${escapeHTML(h.unit)} · ${pct}%</div><div class="habit-week">${Array.from({length:7},(_,i)=>`<i class="${i<Math.min(7,(h.history||[]).length)?'done':''}"></i>`).join('')}</div><div class="habit-card-actions"><span class="habit-card-frequency">历史记录 ${(h.history||[]).length} 次</span><button data-schedule-habit="${h.id}">去调度</button></div></article>`}).join('')}</div>`:'<div class="empty-pool">还没有创建习惯。可以添加阅读、运动或学习等持续行为。</div>';
    }
    $('#executionList').innerHTML=html;
    $('#executionListTitle').textContent=execFilter==='habit'?'习惯管理':execFilter==='task'?'未归属任务':'未归属与习惯';
    $('#executionListHint').textContent=execFilter==='habit'?'查看习惯规则与历史记录':'可在编辑任务时关联目标和阶段。';
    renderExecutionDetail(selectedExecutionId);
  }
  let selectedCandidateId='c-demo-1';
  function renderCandidateDetail(id){
    const c=candidates.find(x=>x.id===id), pane=$('#candidateDetailPane');
    if(!c){pane.innerHTML='<div class="detail-empty"><span class="detail-empty-icon">◎</span><strong>选择一条候选事项</strong><p>在左侧选择内容，查看详情并决定下一步。</p></div>';return;}
    pane.innerHTML=`<div class="detail-eyebrow">CANDIDATE DETAIL</div><div class="detail-title">${escapeHTML(c.title)}</div><div class="detail-meta"><span class="module-pill">${candidateTypeName[candidateCategory(c.category)]}</span><span class="module-pill">${escapeHTML(c.status||'待整理')}</span></div>
      <div class="detail-section"><div class="detail-section-label">上下文</div><div class="detail-section-content">${escapeHTML(c.context||'尚未补充内容。')}${c.source?`<br><span style="color:#8d988f">来源：${escapeHTML(c.source)}</span>`:''}</div></div>
      <div class="detail-section"><div class="detail-section-label">标签</div>${renderBusinessTags(c.tags)||'<div class="detail-section-content">暂无标签</div>'}</div>
      <div class="detail-section"><div class="detail-section-label">清单</div><div data-candidate-material-overview></div></div>
      <div class="detail-section"><div class="detail-section-label">记录信息</div><div class="detail-section-content">创建时间：${new Date(c.createdAt||Date.now()).toLocaleString('zh-CN')}<br>当前状态：${escapeHTML(c.status||'待整理')}</div></div>
      <div class="detail-actions"><button class="primary" data-pane-convert="task" data-candidate-id="${c.id}">转为普通任务</button><button data-pane-convert="goal" data-candidate-id="${c.id}">转为目标</button><button data-pane-convert="event" data-candidate-id="${c.id}">转为日历事件</button><button data-pane-edit-candidate="${c.id}">编辑</button><button class="archive" data-pane-archive-candidate="${c.id}">归档</button><button class="danger" data-pane-delete-candidate="${c.id}">删除</button></div>`;
    workspaceData.renderCandidateMaterialsOverview($('[data-candidate-material-overview]',pane),c);
  }
  function saveCapturedCandidate(candidate){
    candidate.status='待整理';
    candidates.unshift(candidate);
    candidateCount++;
    selectedCandidateId=candidate.id;
    persistRingsState();
    updateStats();
    if($('#candidatePage').classList.contains('active')){
      if(candidateFilter!=='all')candidateFilter=candidate.category;
      $('#candidateStatus').value='待整理';
      $('#candidateTagFilter').value='';
      $('#candidateSearch').value='';
      renderCandidatePage();
    }
  }
  function renderCandidatePage(){
    persistRingsState();
    $('#addCandidatePage').textContent=candidateFilter==='all'?'＋ 快速捕捉':`＋ 捕捉${candidateTypeName[candidateFilter]}`;
    const query=$('#candidateSearch').value.trim().toLowerCase();
    const status=$('#candidateStatus').value;
    const tagFilter=$('#candidateTagFilter');
    const previousTag=tagFilter.value;
    const tags=[...new Set(candidates.flatMap(c=>c.tags||[]))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
    tagFilter.replaceChildren(new Option('全部标签',''),...tags.map(tag=>new Option(tag,tag)));
    tagFilter.value=tags.includes(previousTag)?previousTag:'';
    if(tagFilter.value)tagFilter.dataset.tagTone=businessTagTone(tagFilter.value);
    else delete tagFilter.dataset.tagTone;
    for(const button of $$('[data-candidate-filter], [data-candidate-status]')){
      const active=button.dataset.candidateFilter===candidateFilter||button.dataset.candidateStatus===status;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    }
    const matching=candidates.filter(c=>(candidateFilter==='all'||candidateCategory(c.category)===candidateFilter)&&
      (!tagFilter.value||(c.tags||[]).includes(tagFilter.value))&&(!query||
        `${c.title} ${c.context||''} ${(c.tags||[]).join(' ')}`.toLowerCase().includes(query)));
    const counts={'待整理':0,'已保留':0,'已转化':0,'已归档':0};
    for(const item of matching){
      const state=item.status||'待整理';
      if(Object.hasOwn(counts,state))counts[state]++;
    }
    const rows=matching.filter(c=>status==='all'||(c.status||'待整理')===status);
    const sort=$('#candidateSort').value;
    rows.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'zh-CN'):sort==='oldest'?new Date(a.createdAt||0)-new Date(b.createdAt||0):new Date(b.createdAt||0)-new Date(a.createdAt||0));
    if(!rows.some(c=>c.id===selectedCandidateId))selectedCandidateId=rows[0]?.id||null;
    $('#selectAllCandidates').checked=false;
    $('#candidatePageCount').textContent=`显示 ${rows.length} / ${matching.length} 项`;
    $('#candidateCountAll').textContent=matching.length;
    $('#candidateCountPending').textContent=counts['待整理'];$('#candidateCountKept').textContent=counts['已保留'];
    $('#candidateCountConverted').textContent=counts['已转化'];$('#candidateCountArchived').textContent=counts['已归档'];
    for (const input of $$('#candidatePageList .candidate-check')) input.checked = false;
    updateCandidateList({
      selectedId: selectedCandidateId,
      rows: rows.map(candidate => ({
        id: candidate.id,
        title: candidate.title,
        category: candidateTypeName[candidateCategory(candidate.category)],
        context: candidate.context || '暂无说明',
        status: candidate.status || '待整理',
        created: new Date(candidate.createdAt || Date.now()).toLocaleDateString('zh-CN'),
        tags: Array.isArray(candidate.tags) ? candidate.tags.map(name => ({ name, tone: businessTagTone(name) })) : [],
      })),
    });
    const navCount=$('#candidateNavCount');
    if(navCount)navCount.textContent=String(candidates.filter(c=>c.status!=='已归档').length);
    renderCandidateDetail(selectedCandidateId);
  }

  const captureMaterialsEditor=workspaceData.createCandidateMaterialsEditor($('#candidateChecklist'),showToast);
  const detailMaterialsEditor=workspaceData.createCandidateMaterialsEditor($('#candidateDetailChecklist'),showToast);
  const candidateEditForm=$('#candidateDetailForm');
  const candidateEditTabs=$$('.candidate-edit-tabs [role="tab"]',candidateEditForm);
  const candidateEditDisclosures=$$('.candidate-edit-action,.candidate-edit-category',candidateEditForm);
  function selectFormTab(tab,form=candidateEditForm,tabs=candidateEditTabs){
    for(const button of tabs){
      const selected=tab===button;
      button.classList.toggle('active',selected);
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
      document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;
    }
    $('.modal-scroll',form).scrollTop=0;
  }
  function bindTabKeys(tabs){
    tabs.forEach((tab,index)=>tab.addEventListener('keydown',event=>{
      const next={ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();
      tabs[next].click();
      tabs[next].focus();
    }));
  }
  function bindFormTabs(form,tabs){
    tabs.forEach(tab=>tab.addEventListener('click',()=>selectFormTab(tab,form,tabs)));
    bindTabKeys(tabs);
  }
  function mountContextTabs(formId, checklistHosts, primaryInput) {
    const form=document.getElementById(formId);
    const scroll=$('.modal-scroll',form);
    const bar=document.createElement('div');
    bar.className='module-tabs context-form-tabs';
    bar.setAttribute('role','tablist');
    bar.setAttribute('aria-label','表单分组');
    const basics=document.createElement('div');
    const checklist=document.createElement('div');
    basics.append(...scroll.childNodes);
    checklist.append(...checklistHosts);
    const tabs=[[basics,'basics','基础信息'],[checklist,'checklist','清单']].map(([panel,key,label])=>{
      const tab=document.createElement('button');
      panel.id=formId+'-'+key;
      tab.id=panel.id+'-tab';
      tab.type='button';
      tab.className='module-tab';
      tab.textContent=label;
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls',panel.id);
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',tab.id);
      bar.append(tab);
      return tab;
    });
    if(primaryInput){
      const field=primaryInput.closest('.field');
      field.classList.add('context-main-field');
      scroll.before(field);
    }
    scroll.before(bar);
    scroll.append(basics,checklist);
    bindFormTabs(form,tabs);
    form.addEventListener('invalid',event=>{
      if(basics.contains(event.target)&&basics.hidden)selectFormTab(tabs[0],form,tabs);
    },true);
    selectFormTab(tabs[0],form,tabs);
  }
  function showBasicFields(formId) {
    document.getElementById(formId+'-basics-tab').click();
  }
  mountContextTabs('createForm',[$('#candidateChecklist'),$('#createSharedContext [data-context-checklist]')],$('#createName'));
  mountContextTabs('taskEditForm',[$('#editTaskSharedContext [data-context-checklist]')]);
  mountContextTabs('eventEndForm',[$('#editEventSharedContext [data-context-checklist]')]);
  mountContextTabs('executionCreateForm',[$('#executionSharedContext [data-context-checklist]')]);
  const selectCandidateEditTab=tab=>selectFormTab(tab);
  bindFormTabs(candidateEditForm,candidateEditTabs);
  candidateEditForm.addEventListener('click',event=>{
    for(const disclosure of candidateEditDisclosures){
      if(!disclosure.contains(event.target)||event.target.closest('.candidate-edit-action button'))disclosure.open=false;
    }
  });
  candidateEditForm.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const disclosure=candidateEditDisclosures.find(item=>item.open);
    if(!disclosure)return;
    event.preventDefault();
    event.stopPropagation();
    disclosure.open=false;
    $('summary',disclosure).focus();
  });

  function openCandidateDetail(id){
    const c=candidates.find(x=>x.id===id);if(!c)return;
    $('#candidateDetailId').value=c.id;
    $('#candidateDetailName').value=c.title||'';
    setCandidateDetailCategory(c.category);
    const choices=$$('[name=candidateDetailStatus]',candidateEditForm);
    (choices.find(input=>input.value===c.status)||choices[0]).checked=true;
    candidateEditDisclosures.forEach(item=>{item.open=false;});
    selectCandidateEditTab(candidateEditTabs[0]);
    $('#candidateDetailContext').value=c.context||'';
    $('#candidateDetailSource').value=c.source||'';
    detailMaterialsEditor.reset(c);
    detailTagPicker.reset(c.tags);
    dialogs.open($('#candidateDetailBackdrop'));
    $('#candidateDetailName').focus();
  }

  function addInlineListRow(container,value=''){
    const row=document.createElement('div');row.className='repeat-row';
    row.innerHTML='<input type="text" placeholder="输入子项…" value=""><button type="button" class="repeat-remove" aria-label="删除">×</button>';
    row.querySelector('input').value=value;container.appendChild(row);
  }

  let selectedGoalId='g-demo-1', editingGoalId=null, planningFilter='active', reviewRangeDays=30;
  let viewedStageId=null;
  const stageStatusLabels={not_started:'未开始',in_progress:'进行中',blocked:'受阻',completed:'已完成'};
  const stageEditForm=$('#stageEditForm');
  const stageTabs=$$('[role="tab"]',stageEditForm);
  bindFormTabs(stageEditForm,stageTabs);
  let stageEditTarget,stageLinkTarget;

  function normalizeGoalStages(goal){
    const rows=(goal.stages||[]).filter(value=>typeof value==='string'||value&&typeof value==='object');
    const reserved=new Set(rows.map(row=>row.id).filter(Boolean));
    const used=new Set();
    return rows.map((value,index)=>{
      const stage=typeof value==='string'?{title:value}:value;
      let id=stage.id;
      if(!id||used.has(id)){
        const fallback=`${goal.id}-s${index+1}`;
        id=reserved.has(fallback)||used.has(fallback)?makeId('stage'):fallback;
      }
      used.add(id);
      const status=stage.done===true?'completed':stage.done===false&&stage.status==='completed'?'not_started':
        Object.hasOwn(stageStatusLabels,stage.status)?stage.status:'not_started';
      return {...stage,id,status,done:status==='completed'};
    });
  }
  function getGoalStage(goalId,stageId){
    const goal=goals.find(item=>item.id===goalId);
    return {goal,stage:goal?.stages?.find(item=>item.id===stageId)};
  }
  const pinnedStageList=$('#pinnedStageList');
  const pinnedStageToggle=$('#pinnedStages .pinned-stage-toggle');
  function canPinStage(goal,stage){
    return stageDisplayState(goal,stage)==='in_progress';
  }
  function stagePinButton(stage,status){
    if(status!=='in_progress')return '';
    return `<button type="button" class="secondary-button" data-pin-planning-stage="${escapeHTML(stage.id)}" aria-pressed="${stage.sidebarPinned===true}" title="${stage.sidebarPinned===true?'取消挂起':'添加到挂起事项'}">${stage.sidebarPinned===true?'取消挂起':'挂起'}</button>`;
  }
  function taskPinButton(task){
    if(!isPinnableTask(task))return '';
    const pinned=task.sidebarPinned===true;
    const label=escapeHTML(task.title);
    return `<button type="button" class="secondary-button" data-pin-execution-task="${escapeHTML(task.id)}" aria-pressed="${pinned}" aria-label="${pinned?'取消挂起':'挂起'} ${label}">${pinned?'取消挂起':'挂起'}</button>`;
  }
  function setTaskPinned(task,pinned){
    if(pinned&&!isPinnableTask(task))return;
    if(pinned)task.sidebarPinned=true;
    else delete task.sidebarPinned;
    persistRingsState();
    $$('[data-pin-execution-task]').filter(button=>button.dataset.pinExecutionTask===task.id).forEach(button=>{
      button.textContent=pinned?'取消挂起':'挂起';
      button.setAttribute('aria-pressed',String(pinned));
      button.setAttribute('aria-label',`${button.textContent} ${task.title}`);
    });
    showToast(pinned?'任务已添加到挂起事项。':'已取消挂起。');
  }
  function taskCompletionCheckbox(task){
    const state=taskStatus(task),completed=state==='completed';
    const label=escapeHTML(`${completed?'恢复待办':'完成'} ${task.title}`);
    const disabled=['cancelled','abandoned','archived'].includes(state);
    return `<input type="checkbox" class="task-completion-check" data-task-completion="${escapeHTML(task.id)}" aria-label="${label}" title="${label}" ${completed?'checked':''} ${disabled?'disabled':''}>`;
  }
  function pinnedCardKey(card){
    return JSON.stringify([card.dataset.goalId,card.dataset.stageId,card.dataset.pinnedTaskId]);
  }
  function isPinnableTask(task){
    return ['not_started','in_progress','blocked'].includes(taskStatus(task));
  }
  function pinnedTaskEntries(items,includeSubtasks){
    return items.flatMap(task=>{
      const children=includeSubtasks?pinnedTaskEntries(taskSubtasks(task),false):[];
      return isPinnableTask(task)?[{task,children}]:children;
    });
  }
  function pinnedSubtaskButton(task,compact=false){
    if(task.parentTaskId)return '';
    return `<button type="button" class="text-action pinned-subtask-add" data-pinned-add-subtask="${escapeHTML(task.id)}" aria-expanded="false" title="添加子任务" aria-label="为 ${escapeHTML(task.title)} 添加子任务">${compact?'＋':'＋ 子任务'}</button>`;
  }
  function renderPinnedTaskTree(items){
    if(!items.length)return '';
    return `<ul class="pinned-task-tree">${items.map(({task,children})=>{
      const status=taskDisplayState(task);
      const title=escapeHTML(task.title),id=escapeHTML(task.id);
      const label=escapeHTML(taskDisplayLabel(status));
      return `<li><div class="pinned-task-row">
        ${taskCompletionCheckbox(task)}
        <button type="button" class="pinned-tree-task" data-pinned-task-open="${id}" data-work-state="${status}" title="${title}" aria-label="${title} · ${label}"><span class="task-status-icon" aria-hidden="true">${TASK_STATUS_ICONS[status]}</span><strong>${title}</strong></button>
        ${pinnedSubtaskButton(task,true)}
        </div>
        ${renderPinnedTaskTree(children)}</li>`;
    }).join('')}</ul>`;
  }
  function renderPinnedChildren(items,label,includeSubtasks,actions=''){
    const entries=pinnedTaskEntries(items,includeSubtasks);
    if(!entries.length&&!actions)return '';
    return `<details class="pinned-children"><summary>${label} · ${entries.length}</summary>
      ${renderPinnedTaskTree(entries)||`<p class="pinned-stage-empty">暂无未完成的${label}。</p>`}
      ${actions}
    </details>`;
  }
  function pinnedTaskPath(task,parent){
    const goal=goals.find(item=>item.id===taskGoalId(task));
    const stage=goal?.stages?.find(item=>item.id===(parent||task).stageId);
    return [goal?directionName(goal):'未归属方向',goal?.title,stage?.title,parent?.title].filter(Boolean).join(' › ');
  }
  function renderPinnedItems(){
    const stages=goals.flatMap(goal=>(goal.stages||[])
      .filter(stage=>stage.sidebarPinned===true&&canPinStage(goal,stage))
      .map(stage=>({goal,stage})));
    const stageCards=stages.map(({goal,stage})=>{
      const goalId=escapeHTML(goal.id),stageId=escapeHTML(stage.id);
      const name=escapeHTML(stage.title),goalName=escapeHTML(goal.title),direction=escapeHTML(directionName(goal));
      return `<article class="pinned-stage-card" data-goal-id="${goalId}" data-stage-id="${stageId}">
        <div class="pinned-stage-head">
          <span class="pinned-item-kind">阶段</span>
          <button type="button" class="text-action" data-pinned-remove aria-label="取消挂起 ${name}">取消挂起</button>
        </div>
        <button type="button" class="text-action pinned-stage-name" data-pinned-open>${name}</button>
        <dl class="pinned-stage-path"><dt>方向</dt><dd>${direction}</dd><dt>目标</dt><dd>${goalName}</dd></dl>
        ${renderPinnedChildren(stageTasks(goal,stage),'关联任务',true,`<form class="pinned-stage-form">
          <input name="title" required placeholder="输入任务名称" aria-label="${name}的任务名称">
          <button type="submit" class="secondary-button" aria-label="为 ${name} 添加任务">添加</button>
        </form>`)}
      </article>`;
    }).join('');
    const taskCardItems=allExecutionTasks().filter(task=>task.sidebarPinned===true&&isPinnableTask(task));
    const taskCards=taskCardItems.map(task=>{
      const id=escapeHTML(task.id),title=escapeHTML(task.title);
      const parent=parentOfSubtask(task);
      const path=escapeHTML(pinnedTaskPath(task,parent));
      return `<article class="pinned-stage-card pinned-task-card" data-pinned-task-id="${id}">
        <div class="pinned-stage-head">
          <span class="pinned-item-kind">${parent?'子任务':'任务'}</span>
          ${taskCompletionCheckbox(task)}
          <button type="button" class="text-action pinned-stage-title" data-pinned-task-open="${id}" title="${title}">${title}</button>
          <button type="button" class="text-action" data-unpin-task="${id}" aria-label="取消挂起 ${title}">取消挂起</button>
        </div>
        <small title="${path}">${path}</small>
        <div class="pinned-task-row">${taskStatusChip(task)}${pinnedSubtaskButton(task)}</div>
        ${parent?'':renderPinnedChildren(taskSubtasks(task),'子任务',false)}
      </article>`;
    }).join('');
    const markup=stageCards+taskCards||'<p class="pinned-stage-empty">可挂起进行中的阶段和未完成的任务。</p>';
    const count=stages.length+taskCardItems.length;
    $('.pinned-stage-count',pinnedStageToggle).textContent=String(count);
    pinnedStageToggle.setAttribute('aria-label',`挂起事项，${count} 张卡片`);
    if(pinnedStageList.dataset.markup===markup)return;
    const subtaskForm=$('.pinned-subtask-form',pinnedStageList);
    const subtaskCardKey=subtaskForm?pinnedCardKey(subtaskForm.closest('.pinned-stage-card')):null;
    const restoreSubtaskFocus=subtaskForm?.contains(document.activeElement);
    const savedPanels=new Map($$('.pinned-stage-card',pinnedStageList).map(card=>[
      pinnedCardKey(card),{
        draft:$('.pinned-stage-form:not(.pinned-subtask-form) input',card)?.value,
        open:$('.pinned-children',card)?.open
      }
    ]));
    pinnedStageList.innerHTML=markup;
    pinnedStageList.dataset.markup=markup;
    for(const card of $$('.pinned-stage-card',pinnedStageList)){
      const key=pinnedCardKey(card),saved=savedPanels.get(key);
      if(!saved)continue;
      const input=$('.pinned-stage-form:not(.pinned-subtask-form) input',card),panel=$('.pinned-children',card);
      if(input)input.value=saved.draft||'';
      if(panel)panel.open=Boolean(saved.open);
      if(key===subtaskCardKey){
        const trigger=findPinnedSubtaskButton(card,subtaskForm.dataset.parentTaskId);
        if(trigger){
          attachPinnedSubtaskForm(trigger,subtaskForm);
          if(restoreSubtaskFocus)$('input',subtaskForm).focus({preventScroll:true});
        }
      }
    }
  }
  pinnedStageList.addEventListener('toggle',event=>{
    const panel=event.target;
    if(!panel.matches('.pinned-children')||!panel.isConnected||!panel.open)return;
    for(const other of $$('.pinned-children[open]',pinnedStageList)){
      if(other!==panel)other.open=false;
    }
  },true);
  pinnedStageList.addEventListener('click',event=>{
    const add=event.target.closest('[data-pinned-add-subtask]');
    if(add){openPinnedSubtaskForm(add);return;}
    const cancel=event.target.closest('[data-cancel-pinned-subtask]');
    if(cancel){closePinnedSubtaskForm(cancel.form)?.focus();return;}
    const taskAction=event.target.closest('[data-pinned-task-open],[data-unpin-task]');
    if(taskAction){
      const task=executionTask(taskAction.dataset.pinnedTaskOpen||taskAction.dataset.unpinTask);
      if(!task)return;
      if(taskAction.dataset.unpinTask){setTaskPinned(task,false);return;}
      showExecutionTask(task);
      if(!task.parentTaskId)$('#executionDetailPane .detail-title')?.focus();
      return;
    }
    const action=event.target.closest('[data-pinned-open],[data-pinned-remove]');
    if(!action)return;
    const {goalId,stageId}=action.closest('.pinned-stage-card').dataset;
    const {goal,stage}=getGoalStage(goalId,stageId);
    if(!canPinStage(goal,stage))return;
    if(action.hasAttribute('data-pinned-remove')){
      delete stage.sidebarPinned;
      persistRingsState();
      if(activeModulePage==='planning')renderPlanningDetail(selectedGoalId);
      showToast('已取消挂起。');
      return;
    }
    viewedStageId=stage.id;
    setPlanningView('list');
    revealPlanningGoal(goal);
    $('#stageDetailTitle')?.focus();
  });
  function findPinnedSubtaskButton(card,parentId){
    return $(`[data-pinned-add-subtask="${CSS.escape(parentId)}"]`,card);
  }
  function attachPinnedSubtaskForm(trigger,form){
    trigger.setAttribute('aria-expanded','true');
    trigger.parentElement.after(form);
  }
  function closePinnedSubtaskForm(form){
    const trigger=findPinnedSubtaskButton(form.closest('.pinned-stage-card'),form.dataset.parentTaskId);
    form.remove();
    trigger?.setAttribute('aria-expanded','false');
    return trigger;
  }
  function openPinnedSubtaskForm(trigger){
    const current=$('.pinned-subtask-form',pinnedStageList);
    if(current&&closePinnedSubtaskForm(current)===trigger)return;
    const form=document.createElement('form');
    form.className='pinned-stage-form pinned-subtask-form';
    form.dataset.parentTaskId=trigger.dataset.pinnedAddSubtask;
    form.innerHTML=`<input name="title" required maxlength="160" placeholder="输入子任务名称" aria-label="子任务名称">
      <button type="submit" class="secondary-button">添加</button>
      <button type="button" class="secondary-button pinned-subtask-cancel" data-cancel-pinned-subtask aria-label="取消添加子任务">×</button>`;
    attachPinnedSubtaskForm(trigger,form);
    $('input',form).focus();
  }
  pinnedStageList.addEventListener('keydown',event=>{
    const form=event.target.closest('.pinned-subtask-form');
    if(!form||event.key!=='Escape'||event.isComposing)return;
    event.preventDefault();
    event.stopPropagation();
    closePinnedSubtaskForm(form)?.focus();
  });
  pinnedStageList.addEventListener('change',event=>{
    const input=event.target.closest('[data-task-completion]');
    if(!input)return;
    const task=executionTask(input.dataset.taskCompletion);
    if(!task)return;
    const cardKey=pinnedCardKey(input.closest('.pinned-stage-card'));
    if(!updateExecutionCompletion(task,input.checked)){
      input.checked=taskStatus(task)==='completed';
      return;
    }
    const card=$$('.pinned-stage-card',pinnedStageList).find(item=>pinnedCardKey(item)===cardKey);
    if(card)$$('[data-task-completion]',card).find(control=>control.dataset.taskCompletion===task.id)?.focus({preventScroll:true});
  });
  pinnedStageList.addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.target;
    const input=form.elements.namedItem('title');
    const title=input.value.trim();
    if(!title){input.focus();return;}
    if(form.classList.contains('pinned-subtask-form')){
      const parent=tasks.find(task=>task.id===form.dataset.parentTaskId);
      if(!parent||!isPinnableTask(parent)){closePinnedSubtaskForm(form);return;}
      parent.subtasks=[...taskSubtasks(parent),buildTaskSubtask(parent,title)];
      form.reset();
      renderAll();
      if(['execution','task-management'].includes(activeModulePage))renderExecutionPage();
      if(activeModulePage==='planning')renderPlanningDetail(selectedGoalId);
      showToast('子任务已添加。');
      $('input',form).focus({preventScroll:true});
      return;
    }
    const {goalId,stageId}=form.closest('.pinned-stage-card').dataset;
    const {goal,stage}=getGoalStage(goalId,stageId);
    if(!canPinStage(goal,stage)||stage.sidebarPinned!==true){
      renderPinnedItems();
      showToast('该阶段已不可快速添加任务。');
      return;
    }
    const task={
      id:makeId('t'),title,estimate:appPreferences.defaultEstimate,priority:'medium',
      collection:'未分类',deadline:'未设置',deadlineAt:null,note:'',kind:'standard',
      subtasks:[],done:false,status:'not_started',executionSessions:[],thoughts:[],statusReason:''
    };
    assignTaskPlacement(task,goalId,stageId);
    tasks.unshift(task);
    form.reset();
    renderAll();
    if(['execution','task-management'].includes(activeModulePage))renderExecutionPage();
    if(activeModulePage==='planning')renderPlanningPage();
    showToast('任务已添加到此阶段。');
    $(`[data-goal-id="${CSS.escape(goalId)}"][data-stage-id="${CSS.escape(stageId)}"] input`,pinnedStageList)?.focus();
  });
  function stageTasks(goal,stage){
    return tasks.filter(task=>taskGoalId(task)===goal.id&&task.stageId===stage.id);
  }
  function stageDisplayState(goal,stage,related){
    if(!stage)return 'not_started';
    if(stage.done||stage.status==='completed')return 'completed';
    if(stage.status==='blocked'||stage.status==='in_progress')return stage.status;
    const startedOrDone=task=>['in_progress','completed'].includes(taskDisplayState(task));
    const moving=(related??stageTasks(goal,stage)).some(task=>startedOrDone(task)||taskSubtasks(task).some(startedOrDone));
    return moving?'in_progress':'not_started';
  }
  function openStageEditor(goalId,stageId=null){
    const {goal,stage}=getGoalStage(goalId,stageId);
    if(!goal||(stageId&&!stage))return;
    stageEditTarget={goalId,stageId};
    $('#stageEditTitle').textContent=stage?'编辑阶段':'新增阶段';
    $('#stageEditGoal').textContent=goal.title;
    $('#stageName').value=stage?.title||'';
    $('#stageDescription').value=stage?.description||'';
    $('#stageCriteria').value=stage?.criteria||'';
    $('#stageStart').value=dayOnly(stage?.startDate);
    $('#stageDue').value=dayOnly(stage?.dueDate);
    $('[name=stageStatus][value="'+(stage?.status||'not_started')+'"]',stageEditForm).checked=true;
    $(`[name=stagePriority][value=${planningPriority(stage)}]`).checked=true;
    stageSharedContext.reset(stage);
    $('#stageEditError').textContent='';
    selectFormTab(stageTabs[0],stageEditForm,stageTabs);
    dialogs.open($('#stageEditBackdrop'));
    $('#stageName').focus();
  }
  stageEditForm.addEventListener('submit',event=>{
    event.preventDefault();
    const {goalId,stageId}=stageEditTarget;
    const {goal,stage}=getGoalStage(goalId,stageId);
    if(!goal||(stageId&&!stage))return;
    const title=$('#stageName').value.trim(),startDate=$('#stageStart').value,dueDate=$('#stageDue').value;
    const status=$('[name=stageStatus]:checked',stageEditForm).value;
    const draft=stageSharedContext.collect();
    if(!title||(startDate&&dueDate&&startDate>dueDate)||draft.issue){
      const basics=!title||(startDate&&dueDate&&startDate>dueDate);
      selectFormTab(stageTabs[basics?0:1],stageEditForm,stageTabs);
      $('#stageEditError').textContent=!title?'请输入阶段名称。':basics?'计划完成日期不能早于开始日期。':draft.issue;
      (basics?$(title?'#stageDue':'#stageName'):stageTabs[1]).focus();
      return;
    }
    const values={title,startDate,dueDate,status,priority:$('[name=stagePriority]:checked',stageEditForm).value,done:status==='completed',
      description:$('#stageDescription').value.trim(),criteria:$('#stageCriteria').value.trim(),...draft};
    const saved=stage||{id:makeId('stage')};
    Object.assign(saved,values);
    if(!stage)goal.stages.push(saved);
    viewedStageId=saved.id;
    closeModals();
    revealPlanningGoal(goal);
    $('#stageDetailTitle')?.focus();
    showToast('阶段已保存。');
  });
  stageEditForm.addEventListener('input',event=>{
    if(['stageName','stageStart','stageDue'].includes(event.target.id))$('#stageEditError').textContent='';
  });
  function revealPlanningGoal(goal){
    selectedGoalId=goal.id;
    if(!planningDirectionMatches(goal,planningDirection))planningDirection=goalDirectionId(goal)||'_none';
    if(planningGoalType!=='all'&&planningGoalType!==goalTypeOf(goal))setPlanningGoalType('all');
    if(!planningGoalStatusMatches(goal)){
      setPlanningStatusFilter('all');
    }
    if(!planningGoalMatches(goal,$('#planningSearch').value.trim().toLowerCase()))$('#planningSearch').value='';
    showModulePage('planning');
  }
  function confirmStageRemoval(goal,stages){
    const count=(field)=>stages.reduce((sum,stage)=>sum+(stage[field]?.length||0),0);
    const taskCount=stages.reduce((sum,stage)=>sum+stageTasks(goal,stage).length,0);
    return confirm(`删除 ${stages.length} 个阶段？${taskCount} 个任务改为直接归属目标，${count('checklist')} 条清单和 ${count('materials')} 项资料移入目标。`);
  }
  function moveRemovedStageContents(goal,removed,target){
    const removedIds=new Set(removed.map(stage=>stage.id));
    const normalize=workspaceData.normalizeCandidateParts;
    const context=normalize(target);
    const checklistIds=new Set(context.checklist.map(item=>item.id));
    const materialIds=new Set(context.materials.map(item=>item.id));
    for(const stage of removed){
      const draft=normalize(stage), remap=new Map();
      for(const row of draft.checklist){
        const id=checklistIds.has(row.id)?makeId('check'):row.id;
        checklistIds.add(id);
        remap.set(row.id,id);
        context.checklist.push({...row,id});
      }
      for(const item of draft.materials){
        const id=materialIds.has(item.id)?makeId('material'):item.id;
        materialIds.add(id);
        context.materials.push({...item,id,checklistItemId:remap.get(item.checklistItemId)||null});
      }
    }
    Object.assign(target,context);
    for(const task of tasks){
      if(taskGoalId(task)===goal.id&&removedIds.has(task.stageId))assignTaskPlacement(task,goal.id,'');
    }
    if(removedIds.has(viewedStageId))viewedStageId=null;
  }
  function deletePlanningStage(goalId,stageId){
    const {goal,stage}=getGoalStage(goalId,stageId);
    if(!stage||!confirmStageRemoval(goal,[stage]))return false;
    moveRemovedStageContents(goal,[stage],goal);
    goal.stages=goal.stages.filter(item=>item.id!==stageId);
    revealPlanningGoal(goal);
    showToast('阶段已删除，任务和资料已保留。');
    return true;
  }
  function stageLinkOptions(goal,stage){
    return tasks.filter(task=>{
      const id=taskGoalId(task);
      return (!id||id===goal.id)&&task.stageId!==stage.id;
    }).map(task=>{
      const previous=goal.stages.find(item=>item.id===task.stageId);
      return {id:task.id,title:task.title+(previous?' · '+previous.title:'')};
    });
  }
  function openStageLink(goal,stage){
    stageLinkTarget={goalId:goal.id,stageId:stage.id};
    $('#confirmStageLink').disabled=true;
    renderPlanningChoice($('#stageLinkTask'),$('#stageLinkChoices'),stageLinkOptions(goal,stage),'','请选择任务','搜索任务名称',
      value=>{$('#confirmStageLink').disabled=!value;});
    dialogs.open($('#stageLinkBackdrop'));
    $('button',$('#stageLinkChoices'))?.focus();
  }
  $('#stageLinkForm').addEventListener('submit',event=>{
    event.preventDefault();
    const {goal,stage}=getGoalStage(stageLinkTarget.goalId,stageLinkTarget.stageId);
    const id=$('#stageLinkTask').value;
    if(!stage||!stageLinkOptions(goal,stage).some(item=>item.id===id)){showToast('该任务的归属已变更。');return;}
    assignTaskPlacement(tasks.find(task=>task.id===id),goal.id,stage.id);
    closeModals();
    renderPlanningPage();
    showToast('任务已关联到阶段。');
  });
  function openGoalEditor(id){
    const goal=goals.find(item=>item.id===id);
    if(!goal)return;
    openCreate('goal',false);
    editingGoalId=goal.id;
    $('#createName').value=goal.title;
    $('#createNote').value=goal.context||'';
    $('#goalStartInput').value=dayOnly(goalPlanningField(goal,'startDate'));
    $('#goalDueInput').value=dayOnly(goal.dueDate);
    renderGoalDirectionChoice(goalDirectionId(goal));
    $(`[name=goalStatus][value=${planningGoalStatus(goal)}]`).checked=true;
    $(`[name=goalType][value=${goalTypeOf(goal)}]`).checked=true;
    $('#goalCriteriaInput').value=goalPlanningField(goal,'criteria')||'';
    updateGoalTypeFields();
    $(`[name=goalPriority][value=${planningPriority(goal)}]`).checked=true;
    createSharedContext.reset(goal);
    goalProgress(goal).stages.forEach(stage=>addGoalStage(stage.title,stage.id,false));
    updateCreateFields();
    $('#createName').focus();
  }
  const directionStatusLabels={active:'活跃',paused:'已暂停',archived:'已归档'};
  let planningDirection='all', planningView='list', editingDirectionId=null, directionLinkTarget=null;
  function goalPlanningField(goal,key){
    const metadata=ganttContext[goal.id];
    return metadata&&Object.hasOwn(metadata,key)?metadata[key]:goal[key];
  }
  function goalDirectionId(goal){
    const id=goalPlanningField(goal,'directionId');
    return directions.some(direction=>direction.id===id)?id:'';
  }
  function saveGoalPlanningFields(id,directionId,startDate,criteria){
    ganttContext[id]={...ganttContext[id],directionId,startDate,criteria};
  }
  function directionName(goal){
    return directions.find(direction=>direction.id===goalDirectionId(goal))?.title||'未归属方向';
  }
  function planningDirectionMatches(goal,filter){
    const id=goalDirectionId(goal);
    return filter==='all'||(filter==='_none'?!id:id===filter);
  }
  function planningGoalStatus(goal){
    return Object.hasOwn(goalToGanttStatus,goal.status)?goalToGanttStatus[goal.status]:'active';
  }
  function goalWorkState(goal){
    const status=planningGoalStatus(goal);
    return status==='active'?'in_progress':status;
  }
  function planningGoalStatusMatches(goal){
    return planningFilter==='all'||planningFilter===planningGoalStatus(goal);
  }
  function renderGoalDirectionChoice(selected){
    const options=directions.filter(direction=>direction.status!=='archived'||direction.id===selected);
    renderPlanningChoice($('#goalDirectionInput'),$('#goalDirectionChoices'),options,selected,'未归属方向','搜索发展方向');
  }
  function setPlanningView(view){
    executionDetailTaskId=null;
    showModulePage(view==='library'?'execution':'planning');
  }
  function updatePlanningView(view){
    planningView=view;
    const detail=view==='library'&&!!executionDetailTaskId;
    const management=activeModulePage==='task-management';
    $('#planningHeading').textContent=management?'任务管理':view==='gantt'?'甘特图':'执行规划';
    $('#planningDescription').textContent=management?'查看任务归属、状态和实际执行记录。':view==='gantt'?'查看目标、阶段和任务排期。':'按目标和阶段拆解、安排并推进任务。';
    $('#planningViewSwitch').hidden=management||view==='gantt';
    $('#planningTaskFilters').hidden=view!=='list';
    $('#executionTabs').hidden=management;
    $('#taskManagementFilters').hidden=!management;
    for(const option of $('#executionSort').options){
      option.hidden=option.disabled=management&&!['priority','manual'].includes(option.value);
    }
    if(management)$('#executionSort').value=workspaceOrder.taskMode==='manual'?'manual':'priority';
    $('#executionPage').querySelector('.execution-library-overview').hidden=management;
    $('#planningListView').hidden=view!=='list';
    $('#planningGanttView').hidden=view!=='gantt';
    $('#executionPage').hidden=view!=='library';
    $('#executionPage').dataset.scope=detail?'detail':management?'management':'unassigned';
    $('#executionDetailPane').hidden=management&&!managedDetailOpen;
    $('#executionPage').setAttribute('aria-label',detail?'任务详情':management?'任务管理':'未归属任务与习惯');
    $('#executionDetailBack').hidden=!detail;
    $('#planningOverview').hidden=view!=='list';
    $('#planningDirections').hidden=view==='library';
    $('#createPlanningGoal').hidden=view!=='list';
    $('#addExecutionItem').hidden=view!=='library'||detail;
    $('#addLibraryHabit').hidden=view!=='library'||detail||management;
    $$('[data-planning-view]').forEach(button=>button.setAttribute('aria-pressed',String(!detail&&button.dataset.planningView===view)));
  }
  function refreshPlanningTimeline(){
    if(planningView!=='gantt'||!$('#planningPage').classList.contains('active'))return;
    const frame=$('#ringsGanttFrame');
    if(!frame.hasAttribute('src'))frame.src='./gantt.html?embedded=1';
    else frame.contentWindow?.refreshRingsGantt?.(planningDirection,selectedGoalId);
  }
  function renderPlanningDirections(){
    const counts=new Map();
    for(const goal of goals){
      const id=goalDirectionId(goal)||'_none';
      counts.set(id,(counts.get(id)||0)+1);
    }
    const list=$('#planningDirectionList');
    const selected=directions.find(direction=>direction.id===planningDirection);
    const unassigned={id:'_none',title:'未归属方向'};
    const options=[...directions,unassigned];
    $('#planningDirectionActions').hidden=!selected;
    $('#editPlanningDirection').dataset.editDirection=selected?.id||'';
    const describe=direction=>{
      const count=direction.id==='all'?goals.length:counts.get(direction.id)||0;
      const status=direction.status==='paused'||direction.status==='archived'?directionStatusLabels[direction.status]:'';
      return `${direction.title} · ${count} 个目标${status?' · '+status:''}`;
    };
    if(options.length>5){
      const choices=options.map(direction=>({id:direction.id,title:describe(direction)}));
      renderPlanningChoice($('#planningDirectionValue'),list,choices,planningDirection,
        `全部方向 · ${goals.length} 个目标`,'搜索发展方向',selectPlanningDirection,true,5);
      return;
    }
    list.onclick=list.onkeydown=list.onfocusout=null;
    const all=[{id:'all',title:'全部方向'},...options];
    list.innerHTML=all.map(direction=>{
      const id=escapeHTML(direction.id),title=escapeHTML(direction.title);
      const count=direction.id==='all'?goals.length:counts.get(direction.id)||0;
      const label=escapeHTML(describe(direction));
      const inactive=direction.status==='paused'||direction.status==='archived';
      return `<button type="button" class="choice-button planning-direction-choice" data-plan-direction="${id}" title="${label}" aria-label="${label}" aria-pressed="${direction.id===planningDirection}"><strong>${title}</strong><small>${count}</small>${inactive?workStatusChip(direction.status==='paused'?'on_hold':'archived',directionStatusLabels[direction.status]):''}</button>`;
    }).join('');
  }
  function selectPlanningDirection(id){
    planningDirection=id||'all';
    viewedStageId=null;
    renderPlanningPage();
  }
  function openDirectionGoalLink(){
    const direction=directions.find(item=>item.id===planningDirection);
    if(!direction)return;
    directionLinkTarget=direction.id;
    const options=goals.filter(goal=>goalDirectionId(goal)!==direction.id)
      .map(goal=>({id:goal.id,title:`${goal.title} · ${directionName(goal)}`}));
    const form=$('#directionGoalForm'),choices=$('#directionGoalChoices',form);
    const hint=$('#directionGoalHint',form),submit=$('#confirmDirectionGoal',form);
    $('#directionGoalDestination',form).textContent=`关联到「${direction.title}」`;
    function update(selection){
      const goal=goals.find(item=>item.id===selection);
      const owner=goal&&goalDirectionId(goal);
      submit.disabled=!goal;
      hint.textContent=owner?`「${goal.title}」将从「${directionName(goal)}」移入此方向。`:
        options.length?'每个目标归属一个发展方向。':'当前没有可关联的其他目标。';
    }
    renderPlanningChoice($('#directionGoalId',form),choices,options,'','取消选择','搜索目标名称或当前方向',update);
    update('');
    dialogs.open($('#directionGoalBackdrop'));
    ($('button',choices)||$('.modal-close',form)).focus();
  }
  function openDirectionEditor(id){
    const direction=directions.find(item=>item.id===id);
    editingDirectionId=direction?.id||null;
    $('#planningDirectionTitle').textContent=direction?'编辑发展方向':'新建发展方向';
    $('#planningDirectionName').value=direction?.title||'';
    $('#planningDirectionDescription').value=direction?.description||'';
    const status=Object.hasOwn(directionStatusLabels,direction?.status)?direction.status:'active';
    $(`[name=planningDirectionStatus][value=${status}]`).checked=true;
    dialogs.open($('#planningDirectionBackdrop'));
    $('#planningDirectionName').focus();
  }
  const planningPriorityLabels={high:'高优先级',medium:'中优先级',low:'低优先级'};
  const planningPriorityRanks={high:0,medium:1,low:2};
  let planningStageSort='priority';
  function planningPriority(record){
    return Object.hasOwn(planningPriorityLabels,record?.priority)?record.priority:'medium';
  }
  function comparePlanningPriority(a,b){
    return planningPriorityRanks[planningPriority(a)]-planningPriorityRanks[planningPriority(b)];
  }
  function compareStart(a,b){
    return a===b?0:a<b?-1:1;
  }
  function comparePlanningStart(a,b){
    return compareStart(dayOnly(a.startDate)||dayOnly(goalPlanningField(a,'startDate'))||'9999',
      dayOnly(b.startDate)||dayOnly(goalPlanningField(b,'startDate'))||'9999');
  }
  function taskStartTime(task){
    const starts=taskPlanList(task)
      .filter(plan=>!['cancelled','canceled','abandoned','archived'].includes(plan.status))
      .map(plan=>Date.parse(`${plan.date}T${minutesText(plan.start)}:00`))
      .filter(Number.isFinite);
    if(starts.length)return Math.min(...starts);
    return actualTaskTimes(task).start??Infinity;
  }
  function automaticTaskOrder(a,b){
    return comparePlanningPriority(a,b)||compareStart(taskStartTime(a),taskStartTime(b));
  }
  function orderedRecords(items,scope,manual,compare){
    const ordered=[...items].sort(compare);
    const ids=workspaceOrder[scope];
    if(!manual||!Array.isArray(ids))return ordered;
    const ranks=new Map(ids.map((id,index)=>[id,index]));
    return ordered.sort((a,b)=>(ranks.get(a.id)??ids.length)-(ranks.get(b.id)??ids.length));
  }
  function taskPlacement(task){
    const owner=parentOfSubtask(task)||task;
    return getGoalStage(taskGoalId(owner),owner.stageId);
  }
  function taskOrderScope(task){
    if(task.parentTaskId)return `children:${task.parentTaskId}`;
    const {goal,stage}=taskPlacement(task);
    return `tasks:${JSON.stringify([goal?.id??null,stage?.id??null])}`;
  }
  function effectiveTaskTags(task){
    const {goal,stage}=taskPlacement(task);
    return uniqueTags([...(goal?.tags||[]),...(stage?.tags||[]),...(task.tags||[])]);
  }
  function orderedTasks(items){
    const scopes=new Map();
    for(const task of items){
      const scope=taskOrderScope(task);
      if(!scopes.has(scope))scopes.set(scope,[]);
      scopes.get(scope).push(task);
    }
    const manual=workspaceOrder.taskMode==='manual';
    for(const [scope,records] of scopes)scopes.set(scope,orderedRecords(records,scope,manual,automaticTaskOrder));
    const automatic=[...items].sort(automaticTaskOrder);
    return manual?automatic.map(task=>scopes.get(taskOrderScope(task)).shift()):automatic;
  }
  function setTaskOrderMode(mode){
    workspaceOrder.taskMode=mode;
    $('#planningTaskSort').value=mode;
    $('#executionSort').value=mode;
  }
  function sortPlanningRecords(items,scope,mode){
    return orderedRecords(items,scope,mode==='manual',(a,b)=>comparePlanningPriority(a,b)||comparePlanningStart(a,b));
  }
  function planningPriorityBadge(record){
    const priority=planningPriority(record);
    return `<span class="planning-priority" data-priority="${priority}">${planningPriorityLabels[priority]}</span>`;
  }
  function planningOrderHandle(title){
    const label=escapeHTML(`调整 ${title} 的顺序，可拖动或按上下方向键`);
    return `<button type="button" class="planning-order-handle" draggable="true" aria-label="${label}" title="${label}"><span aria-hidden="true">⠿</span></button>`;
  }
  const goalTypeLabels={outcome:'成果目标',ongoing:'持续目标'};
  let planningGoalType='all';
  function goalTypeOf(goal){
    return goal.goalType==='ongoing'?'ongoing':'outcome';
  }
  function updateGoalTypeFields(){
    const ongoing=$('[name=goalType]:checked').value==='ongoing';
    const completed=$('[name=goalStatus][value=completed]');
    completed.closest('label').hidden=ongoing;
    completed.disabled=ongoing;
    if(ongoing&&completed.checked)$('[name=goalStatus][value=active]').checked=true;
    $('#goalCriteriaField').hidden=ongoing;
    $('#goalDatesHint').hidden=!ongoing;
    $('#goalDueLabel').textContent=ongoing?'目标日期（可留空）':'目标日期';
    $('#goalTypeHint').textContent=ongoing?'可持续添加阶段和任务，阶段完成后目标仍可继续推进。':'有明确交付结果，达成条件后可标记完成。';
  }
  function goalTypeBadge(goal){
    const type=goalTypeOf(goal);
    return `<span class="planning-goal-type" data-type="${type}"><span aria-hidden="true">${type==='ongoing'?'↻':'◎'}</span> ${goalTypeLabels[type]}</span>`;
  }
  function ongoingGoalStageText(goal,progress){
    const stages=progress.stages.map(stage=>({title:stage.title,status:stageDisplayState(goal,stage)}));
    const active=stages.filter(stage=>stage.status==='in_progress');
    if(active.length)return `进行中阶段 · ${active.map(stage=>stage.title).join('、')}`;
    const next=stages.find(stage=>stage.status==='blocked')||stages.find(stage=>stage.status==='not_started');
    if(next)return `${next.status==='blocked'?'受阻阶段':'待推进'} · ${next.title}`;
    return progress.total?'当前阶段已完成':'尚未添加阶段';
  }
  function goalProgress(goal){
    const stages=goal.stages||[];
    const done=stages.filter(s=>s.done).length;
    return {stages,done,total:stages.length,pct:goalTypeOf(goal)==='ongoing'?null:stages.length?Math.round(done/stages.length*100):0};
  }
  function renderGoalDetailFields(goal,ongoing){
    const context=String(goal.context??'').trim();
    const criteria=ongoing?'':String(goalPlanningField(goal,'criteria')??'').trim();
    const start=dayOnly(goalPlanningField(goal,'startDate')), due=dayOnly(goal.dueDate);
    const dates=[start&&`开始 ${escapeHTML(start)}`,due&&`目标日期 ${escapeHTML(due)}`].filter(Boolean);
    const dateMissing=ongoing?!start&&!due:!start||!due;
    const empty=[!context&&'备注',!ongoing&&!criteria&&'完成条件',dateMissing&&'日期'].filter(Boolean);
    return {
      criteria:criteria?`<div class="detail-section"><h3 class="planning-detail-section-title">完成条件</h3><div class="detail-section-content goal-criteria">${escapeHTML(criteria)}</div></div>`:'',
      extra:`${context?`<div class="detail-section"><h3 class="planning-detail-section-title">备注</h3><div class="detail-section-content goal-criteria">${escapeHTML(context)}</div></div>`:''}
        ${dates.length?`<div class="detail-section"><div class="detail-section-content">${dates.join(' · ')}</div></div>`:''}
        ${empty.length?`<details class="detail-section planning-unfilled-fields"><summary>${empty.join('、')}</summary>
          <div class="detail-section-content">未填写${empty.join('、')}。可在编辑目标时补充。</div></details>`:''}`
    };
  }
  function renderPlanningDetail(id){
    const goal=goals.find(g=>g.id===id),pane=$('#planningDetailPane');
    const viewKey=goal?.id||"";
    const sameGoal=pane.dataset.viewKey===viewKey;
    if(!sameGoal){
      pane.dataset.viewKey=viewKey;
      pane.scrollTop=0;
    }
    if(!goal){pane.innerHTML='<div class="detail-empty"><span class="detail-empty-icon">◎</span><strong>选择一个目标</strong><p>查看目标说明、阶段进度与关联任务。</p></div>';return;}
    const expandedStage=goal.stages.find(item=>item.id===viewedStageId);
    if(!expandedStage)viewedStageId=null;
    const goalContextOpen=sameGoal&&$('.planning-goal-context-panel',pane)?.open;
    const stageContext=$('.planning-stage-meta-panel',pane);
    const stageContextOpen=sameGoal&&expandedStage&&stageContext?.dataset.stageId===expandedStage.id&&stageContext.open;
    const p=goalProgress(goal);
    const stageIds=new Set(goal.stages.map(stage=>stage.id));
    const linkedTasks=tasks.filter(task=>taskGoalId(task)===goal.id&&!stageIds.has(task.stageId));
    const sourceCandidate=candidates.find(item=>item.id===(goal.sourceCandidateId||goal.sourceCandidate));
    const ongoing=goalTypeOf(goal)==='ongoing';
    const fields=renderGoalDetailFields(goal,ongoing);
    const canSort=p.total>1;
    const ordered=sortPlanningRecords(p.stages,`stages:${goal.id}`,planningStageSort);
    const stages=ordered.map(stage=>{
      const related=stageTasks(goal,stage);
      return {stage,related,status:stageDisplayState(goal,stage,related)};
    });
    const markLabel=ongoing?(goal.status==='已归档'?'恢复目标':'归档目标'):(goal.status==='已完成'?'重新打开目标':'标记目标完成');
    pane.innerHTML=`<section class="planning-goal-detail">
      <header class="planning-detail-header">
        <div class="planning-detail-line">
          <div class="detail-eyebrow">当前目标 · ${escapeHTML(directionName(goal))}</div>
          <div class="planning-detail-header-actions">
            <button type="button" class="secondary-button" id="planningEditGoal" aria-label="编辑目标">编辑</button>
            <details class="planning-goal-menu">
              <summary class="secondary-button" aria-label="更多操作" title="更多操作">•••</summary>
              <div><button type="button" class="text-action" id="planningMarkGoal">${markLabel}</button>
              <button type="button" class="text-action danger" data-delete-goal="${escapeHTML(goal.id)}">删除目标</button></div>
            </details>
          </div>
        </div>
        <div class="detail-title">${escapeHTML(goal.title)}</div>
        <div class="detail-meta">${goalTypeBadge(goal)}${workStatusChip(goalWorkState(goal),goal.status||'进行中')}${planningPriorityBadge(goal)}${dayOnly(goal.dueDate)?`<span class="planning-goal-meta">目标日期 ${escapeHTML(dayOnly(goal.dueDate))}</span>`:''}</div>
      ${p.total?`<div class="planning-goal-progress">${ongoing?`<div class="detail-section-content planning-detail-summary"><strong>${escapeHTML(ongoingGoalStageText(goal,p))}</strong><br>累计完成 ${p.done} 个阶段 · 待推进 ${p.total-p.done} 个阶段</div>`:
        `<div class="detail-section-content planning-detail-summary">${p.done}/${p.total} 阶段完成 · ${p.pct}%</div><div class="detail-progress"><span style="width:${p.pct}%"></span></div>`}</div>`:''}
      </header>
      <div class="detail-section">
      <div class="planning-detail-line">
        <h3 class="planning-detail-section-title">子阶段${p.total?` · ${p.total} 项`:''}</h3>
        <div class="planning-stage-inline-actions">
      ${canSort?`<div class="choice-group planning-stage-sort" role="group" aria-label="阶段排序">
        <button type="button" class="choice-button" data-stage-sort="manual" aria-pressed="${planningStageSort==='manual'}">手动顺序</button>
        <button type="button" class="choice-button" data-stage-sort="priority" aria-pressed="${planningStageSort==='priority'}">优先级与开始时间</button>
      </div>`:''}
          <button type="button" class="primary-button" id="addPlanningStage">＋ 新增阶段</button>
        </div>
      </div>
      ${stages.length?`<div class="planning-stage-grid">${stages.map(({stage,related,status})=>{
        const expanded=stage===expandedStage;
        const stageId=escapeHTML(stage.id);
        const stateHint=status!==stage.status?'有进行中或已完成的任务，阶段自动显示进行中':'切换阶段状态';
        return `<div class="planning-stage-card planning-order-row${expanded?' is-expanded':''}" data-work-state="${status}" data-planning-order="${escapeHTML(stage.id)}" data-order-scope="${escapeHTML(`stages:${goal.id}`)}">
          <div class="planning-stage-summary">
            ${canSort?planningOrderHandle(stage.title):''}
            <button type="button" class="planning-task-link planning-stage-toggle" data-view-stage="${escapeHTML(stage.id)}" aria-expanded="${expanded}" ${expanded?'id="stageDetailTitle" aria-controls="planningExpandedStage"':''} title="双击编辑阶段">
              <span><strong title="${escapeHTML(stage.title)}">${escapeHTML(stage.title)}</strong><small>${escapeHTML(stage.dueDate||'未设完成日期')} · 任务 ${related.filter(task=>taskStatus(task)==='completed').length}/${related.length} · ${planningPriorityLabels[planningPriority(stage)]}</small></span>
              <span aria-hidden="true" data-stage-chevron>${expanded?'▾':'›'}</span>
            </button>
            <div class="planning-stage-state-row">
              <select class="task-status-chip planning-stage-status" data-change-stage-status="${stageId}" aria-label="切换 ${escapeHTML(stage.title)} 的阶段状态" title="${stateHint}">
              ${Object.entries(stageStatusLabels).map(([value,label])=>`<option value="${value}" ${value===status?'selected':''}>${TASK_STATUS_ICONS[value]} ${label}</option>`).join('')}
              </select>
            </div>
            <div class="planning-stage-inline-actions planning-stage-command-bar" role="group" aria-label="阶段操作">
              <button type="button" class="secondary-button" data-new-stage-task="${stageId}" title="新建阶段任务">加任务</button>
              <button type="button" class="secondary-button" data-stage-command="link" title="关联已有任务">关联</button>
              ${stagePinButton(stage,status)}
              <button type="button" class="secondary-button" data-edit-planning-stage="${stageId}" title="编辑阶段">编辑</button>
              <button type="button" class="secondary-button" data-stage-command="complete" title="${stage.done?'重新打开阶段':'标记阶段完成'}">${stage.done?'重开':'完成'}</button>
              <button type="button" class="secondary-button danger" data-stage-command="delete" title="删除阶段">删除</button>
            </div>
          </div>
          ${renderPlanningTaskList(related,stage.id)}
          ${expanded?renderStageDetail(stage,stageContextOpen):''}
        </div>`;
      }).join('')}</div>`:'<div class="detail-section-content">还没有子阶段。</div>'}
      </div>
      <div class="detail-section">
        <div class="planning-detail-line">
          <h3 class="planning-detail-section-title">目标直属任务${linkedTasks.length?` · ${linkedTasks.length} 项`:''}</h3>
          <button type="button" class="secondary-button" id="planningCreateTask">＋ 新建任务</button>
        </div>
        ${renderPlanningTaskList(linkedTasks)}
      </div>
      <details class="detail-section planning-goal-context-panel" ${goalContextOpen?'open':''}>
        <summary>备注、完成条件与资料</summary>
        ${fields.criteria}${fields.extra}${renderRecordContextSummary(goal)}
        ${sourceCandidate?`<div class="detail-section"><div class="detail-section-label">来源候选事项</div><button type="button" class="planning-task-link" data-planning-source="${escapeHTML(sourceCandidate.id)}">${escapeHTML(sourceCandidate.title)}</button></div>`:''}
      </details>
    </section>`;
    mountRecordContextSummary($('.planning-goal-context-panel',pane),goal);
    if(expandedStage)mountRecordContextSummary($('#planningExpandedStage',pane),expandedStage);
  }
  function taskCompletionTime(task){
    if(taskStatus(task)!=='completed')return null;
    const event=ringsEventLog.findLast(entry=>entry.entity==='task'&&entry.entityId===task.id
      &&entry.action==='task.status_changed'&&entry.toStatus==='completed');
    const time=Date.parse(event?.occurredAt);
    return Number.isFinite(time)?time:null;
  }
  function formatTaskTime(time,compact=false){
    if(time===null||!Number.isFinite(time))return '未记录';
    return new Date(time).toLocaleString('zh-CN',{
      ...(compact?{}:{year:'numeric'}),month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false
    });
  }
  function renderManagedTaskTimes(task){
    const scheduled=taskPlanList(task).filter(plan=>!['cancelled','canceled','archived','abandoned'].includes(plan.status));
    const first=scheduled[0];
    const planStart=first?fromISO(first.date):null;
    if(first)planStart.setMinutes(Number(first.start));
    const planEnd=first?Math.max(...scheduled.map(plan=>Number(planEndDateTime(plan)))):null;
    const {start,end}=actualTaskTimes(task);
    const completion=taskCompletionTime(task);
    return `<span class="managed-tree-time"><b>计划起止</b> ${first?`${formatTaskTime(Number(planStart),true)} → ${formatTaskTime(planEnd,true)}${scheduled.length>1?`（${scheduled.length} 段）`:''}`:'未排期'}</span>
      <span class="managed-tree-time"><b>实际开始</b> ${formatTaskTime(start,true)}</span>
      <span class="managed-tree-time"><b>实际结束</b> ${formatTaskTime(end,true)}${completion!==null?`<small>标记完成 ${formatTaskTime(completion,true)}</small>`:''}</span>`;
  }
  function renderManagedTaskTree(records,expandMatches,expandCompleted){
    const matches=new Set(records.map(task=>task.id));
    const isCompleted=task=>taskStatus(task)==='completed';
    const byGoal=new Map();
    for(const task of new Set(records.map(task=>parentOfSubtask(task)||task))){
      const {goal,stage}=taskPlacement(task);
      if(!byGoal.has(goal))byGoal.set(goal,new Map());
      const byStage=byGoal.get(goal);
      if(!byStage.has(stage))byStage.set(stage,[]);
      byStage.get(stage).push(task);
    }
    function branch(key,label,content,header,defaultOpen=true){
      const id=JSON.stringify(key);
      const open=(defaultOpen?expandMatches:expandCompleted)||(managedTaskBranchState.get(id)??defaultOpen);
      const toggle=`<button type="button" class="managed-tree-toggle" data-managed-branch="${escapeHTML(id)}"
        aria-label="${escapeHTML(label)}" aria-expanded="${open}"></button>`;
      return `<div class="managed-tree-branch">${header(toggle)}<div class="managed-tree-children"${open?'':' hidden'}>${content}</div></div>`;
    }
    function heading(label,kind,depth,content,key){
      return branch(key,label,content,toggle=>`<div class="managed-tree-heading managed-tree-${kind}" style="--task-depth:${depth}">
        ${toggle}<strong>${escapeHTML(label)}</strong></div>`,kind!=='completed');
    }
    function taskRow(task,depth,context=false,toggle=''){
      const id=escapeHTML(task.id);
      const completed=isCompleted(task);
      return `<div class="planning-task-row managed-tree-row${context?' is-context':completed?' is-completed':''}" style="--task-depth:${depth}"
        data-planning-order="${id}" data-order-scope="${escapeHTML(taskOrderScope(task))}" data-order-group="${completed?'completed':'pending'}">
        <div class="managed-tree-name">${toggle||'<span class="managed-tree-spacer"></span>'}
          ${context?'':planningOrderHandle(task.title)+taskCompletionCheckbox(task)}
          <button type="button" class="planning-task-link" data-open-linked-task="${id}">${escapeHTML(task.title)}</button>
          ${context?'<small>父任务</small>':''}
        </div>
        <span class="managed-tree-status">${context?'':taskStatusChip(task)}</span>
        ${context?'':renderManagedTaskTimes(task)}
      </div>`;
    }
    function renderSiblings(items,depth,render){
      const ordered=orderedTasks(items);
      const completed=ordered.filter(task=>matches.has(task.id)&&isCompleted(task));
      const completedIds=new Set(completed.map(task=>task.id));
      const current=ordered.filter(task=>!completedIds.has(task.id)).map(render).join('');
      return completed.length?current+heading(`已完成 · ${completed.length}`,'completed',depth,
        completed.map(render).join(''),['completed',taskOrderScope(completed[0])]):current;
    }
    function taskRows(items,depth){
      return renderSiblings(items,depth,task=>{
        const children=taskSubtasks(task).filter(child=>matches.has(child.id));
        return children.length
          ?branch(['task',task.id],`子任务 · ${task.title}`,
            renderSiblings(children,depth+1,child=>taskRow(child,depth+1)),toggle=>taskRow(task,depth,!matches.has(task.id),toggle))
          :taskRow(task,depth);
      });
    }
    const goalOrder=sortPlanningRecords(goals,'goals',workspaceOrder.goalMode);
    return [...goalOrder,undefined].filter(goal=>byGoal.has(goal)).map(goal=>{
      const byStage=byGoal.get(goal);
      const stages=sortPlanningRecords(goal?.stages||[],`stages:${goal?.id}`,planningStageSort);
      const content=[...stages,undefined].filter(stage=>byStage.has(stage)).map(stage=>{
        const rows=taskRows(byStage.get(stage),stage?2:1);
        return stage?heading(stage.title,'stage',1,rows,['stage',goal.id,stage.id]):rows;
      }).join('');
      return heading(goal?.title||'未归属','goal',0,content,['goal',goal?.id]);
    }).join('');
  }
  function taskQuickActions(task){
    const states=['not_started','in_progress','blocked'];
    const parent=parentOfSubtask(task);
    if(!states.includes(taskStatus(task))||(parent&&!states.includes(taskStatus(parent))))return '';
    const id=escapeHTML(task.id),title=escapeHTML(task.title);
    const startLabel=activeExecutionSession(task)?'看调度':taskDisplayState(task)==='interrupted'?'继续':'开始';
    return `<button type="button" class="text-action" data-quick-start="${id}" aria-label="${startLabel} ${title}">${startLabel}</button>
      <button type="button" class="text-action" data-plan-planning-task="${id}" aria-label="排期 ${title}">排期</button>`;
  }
  function renderPlanningTaskList(items,stageId=''){
    if(!items.length)return `<p class="planning-stage-task-empty">${stageId?'尚未关联任务。':'暂无直属任务。'}</p>`;
    const matches=task=>taskStateFilterMatch(task,$('#planningTaskStatus').value);
    const row=(task,child=false,context=false)=>{
      const title=`<button type="button" class="planning-task-link" data-open-linked-task="${escapeHTML(task.id)}">${escapeHTML(task.title)}</button>`;
      return `<div class="planning-task-row${child?' is-subtask':''}${context?' is-context':''}"
        data-planning-order="${escapeHTML(task.id)}" data-order-scope="${escapeHTML(taskOrderScope(task))}">
      ${context?'':planningOrderHandle(task.title)}
      ${context?'':taskCompletionCheckbox(task)}
      ${title}
      ${taskStatusChip(task)}
      ${context?'<small>父任务</small>':taskQuickActions(task)}
      ${context?'':`<button type="button" class="text-action" data-edit-planning-task="${escapeHTML(task.id)}" aria-label="编辑${child?'子任务':'任务'} ${escapeHTML(task.title)}">编辑</button>
      ${child?'':`<button type="button" class="text-action" data-add-planning-subtask="${escapeHTML(task.id)}" aria-label="为 ${escapeHTML(task.title)} 添加子任务" aria-expanded="false">＋ 子任务</button>`}
      ${taskPinButton(task)}
      ${stageId&&!child?`<button type="button" class="text-action" data-unlink-stage-task="${escapeHTML(task.id)}" aria-label="移出阶段 ${escapeHTML(task.title)}">移出</button>`:''}
      <button type="button" class="text-action danger" data-delete-task="${escapeHTML(task.id)}" aria-label="删除 ${escapeHTML(task.title)}">删除</button>`}
    </div>`;
    };
    const rows=orderedTasks(items).map(task=>{
      const children=orderedTasks(taskSubtasks(task)).filter(matches);
      const matched=matches(task);
      return matched||children.length?row(task,false,!matched)+children.map(child=>row(child,true)).join(''):'';
    }).join('');
    return rows?`<div class="planning-stage-task-list">${rows}</div>`:'<p class="planning-stage-task-empty">没有符合筛选条件的任务。</p>';
  }
  function renderStageDetail(stage,contextOpen){
    const stageId=escapeHTML(stage.id);
    return `<section class="planning-stage-inline" id="planningExpandedStage" aria-label="${escapeHTML(stage.title)}阶段详情">
      <details class="detail-section planning-stage-meta-panel" data-stage-id="${stageId}" ${contextOpen?'open':''}>
        <summary>阶段说明、日期与资料</summary>
        <div class="detail-section-content">${planningPriorityBadge(stage)} · 开始 ${escapeHTML(stage.startDate||'未设置')} · 计划完成 ${escapeHTML(stage.dueDate||'未设置')}</div>
        <div class="detail-section"><div class="detail-section-label">阶段说明</div><div class="detail-section-content stage-detail-text">${escapeHTML(stage.description||'暂无说明')}</div></div>
        <div class="detail-section"><div class="detail-section-label">完成条件</div><div class="detail-section-content stage-detail-text">${escapeHTML(stage.criteria||'尚未填写完成条件')}</div></div>
        ${renderRecordContextSummary(stage)}
      </details>
    </section>`;
  }
  function planningGoalMatches(goal,query){
    if(!query)return true;
    const stages=goal.stages.flatMap(stage=>[stage.title,stage.description,...(stage.tags||[])]);
    return [goal.title,goal.context,...(goal.tags||[]),...stages].join(' ').toLowerCase().includes(query);
  }
  function renderPlanningPage(){
    updateWorkspaceSummary();
    persistRingsState();
    renderPlanningDirections();
    const activeDirections=directions.filter(direction=>direction.status==='active'||!direction.status).length;
    const active=goals.filter(goal=>planningGoalStatus(goal)==='active').length;
    const todayDate=toISO(new Date()),nearDate=toISO(addDays(new Date(),20));
    const nearStages=goals.flatMap(goal=>goal.stages).filter(stage=>!stage.done&&stage.dueDate>=todayDate&&stage.dueDate<=nearDate).length;
    const goalIds=new Set(goals.map(goal=>goal.id));
    const linkedTasks=tasks.filter(task=>goalIds.has(taskGoalId(task))).length;
    $('#planningOverview').innerHTML=`<div class="planning-kpi" data-card-tone="green"><label>活跃方向</label><strong>${activeDirections}</strong><small>长期投入领域</small></div><div class="planning-kpi" data-card-tone="blue"><label>进行中目标</label><strong>${active}</strong><small>当前承担的结果</small></div><div class="planning-kpi" data-card-tone="amber"><label>近期阶段节点</label><strong>${nearStages}</strong><small>未来 20 天到期</small></div><div class="planning-kpi" data-card-tone="neutral"><label>目标关联任务</label><strong>${linkedTasks}</strong><small>归属目标或阶段</small></div>`;
    const query=$('#planningSearch').value.trim().toLowerCase();
    let rows=goals.filter(goal=>(planningGoalType==='all'||planningGoalType===goalTypeOf(goal))&&planningGoalStatusMatches(goal)&&planningDirectionMatches(goal,planningDirection)&&planningGoalMatches(goal,query));
    const sort=$('#planningSort [aria-pressed="true"]').dataset.sort;
    if(sort==='priority'||sort==='manual')rows=sortPlanningRecords(rows,'goals',sort);
    if(['progress','deadline','updated'].includes(sort))rows.sort((a,b)=>sort==='progress'?(goalProgress(b).pct??-1)-(goalProgress(a).pct??-1):sort==='deadline'?String(a.dueDate||'9999').localeCompare(String(b.dueDate||'9999')):new Date(b.createdAt||0)-new Date(a.createdAt||0));
    if(!rows.some(goal=>goal.id===selectedGoalId)){
      selectedGoalId=rows[0]?.id||null;
      viewedStageId=null;
    }
    $('#planningCount').textContent=`${rows.length} 个目标`;
    $('#planningGoalList').innerHTML=rows.length?rows.map(goal=>{
      const progress=goalProgress(goal);
      const ongoing=goalTypeOf(goal)==='ongoing';
      const activeStages=ongoing?progress.stages.filter(stage=>stageDisplayState(goal,stage)==='in_progress').length:0;
      const summary=ongoing
        ?`已完成 ${progress.done} · 进行中 ${activeStages} · 待推进 ${progress.total-progress.done-activeStages}`
        :`${progress.done} / ${progress.total} 阶段完成${progress.total?` · ${progress.pct}%`:''}`;
      const date=dayOnly(goal.dueDate)||dayOnly(goalPlanningField(goal,'startDate'));
      const dateLabel=dayOnly(goal.dueDate)?'目标日期':'开始';
      const context=String(goal.context??'').trim();
      const criteria=ongoing?'':String(goalPlanningField(goal,'criteria')??'').trim();
      const id=escapeHTML(goal.id);
      return `<article class="planning-goal-card ${selectedGoalId===goal.id?'selected':''}" tabindex="0" aria-current="${selectedGoalId===goal.id}" data-work-state="${goalWorkState(goal)}" data-select-goal="${id}" data-planning-order="${id}" data-order-scope="goals">
        ${planningOrderHandle(goal.title)}
        <div class="planning-goal-top"><strong class="planning-goal-title">${escapeHTML(goal.title)}</strong><span class="planning-goal-selected" aria-hidden="true">已选</span></div>
        <div class="planning-goal-badges">${goalTypeBadge(goal)}${planningPriorityBadge(goal)}${workStatusChip(goalWorkState(goal),goal.status||'进行中')}</div>
        <div class="planning-goal-meta"><span>${escapeHTML(directionName(goal))}</span>${date?`<span>${dateLabel} ${escapeHTML(date)}</span>`:''}</div>
        ${context?`<p class="planning-goal-summary" title="${escapeHTML(context)}">${escapeHTML(context)}</p>`:''}
        ${criteria&&criteria!==context?`<p class="planning-goal-summary" title="${escapeHTML(criteria)}">完成条件 · ${escapeHTML(criteria)}</p>`:''}
        ${renderBusinessTags(goal.tags)}
        <div class="planning-goal-meta"><span>${summary}</span></div>
        ${!ongoing&&progress.total?`<div class="planning-progress" aria-hidden="true"><span style="width:${progress.pct}%"></span></div>`:''}
      </article>`;
    }).join(''):'<div class="empty-pool">还没有符合条件的目标。</div>';
    const today=new Date();today.setHours(0,0,0,0);const end=new Date(today);end.setDate(end.getDate()+7);
    const upcoming=plans.filter(p=>{const d=fromISO(p.date);return p.status!=='cancelled'&&d>=today&&d<end;}).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start).slice(0,8);
    $('#planningUpcomingEmpty').hidden=upcoming.length>0;
    $('#planningUpcomingSection').hidden=upcoming.length===0;
    $('#planningUpcoming').innerHTML=upcoming.map(p=>{const d=fromISO(p.date);return `<div class="planning-upcoming-item" data-edit-upcoming="${escapeHTML(p.id)}" title="双击编辑"><div class="planning-upcoming-date"><strong>${d.getDate()}</strong>${d.getMonth()+1}月</div><div class="planning-upcoming-copy"><strong>${escapeHTML(p.title)}</strong><small>${escapeHTML(p.date)} · ${minutesText(p.start)} · ${p.type==='event'?'日历事件':p.type==='habit'?'习惯':'执行安排'}</small></div></div>`}).join('');
    renderPlanningDetail(selectedGoalId);
    refreshPlanningTimeline();
  }

  const RINGS_REVIEW_KEY='rings-review-v17';
  let reviewV17Period='week', reviewV17Anchor=new Date();
  let statisticsPeriod='week', statisticsAnchor=new Date();
  let reviewV17Draft=null, reviewV17Records=[], reviewV17Improvements=[], reviewV17DraftLoadedKey=null;
  const REVIEW_MINUTES=15;
  const reviewCadences={
    day:{label:'每日复盘',time:'21:00'},
    week:{label:'每周复盘',time:'20:00',weekday:0},
    month:{label:'每月复盘',time:'20:00',monthDay:0}
  };
  function normalizeReviewSchedule(source){
    return Object.fromEntries(Object.entries(reviewCadences).map(([period,defaults])=>{
      const entry=source?.[period];
      const valid=Number.isFinite(Date.parse(entry?.enabledFrom));
      return [period,{
        enabled:entry?.enabled===true&&valid,
        enabledFrom:valid?entry.enabledFrom:null,
        time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entry?.time)?entry.time:defaults.time,
        weekday:Number.isInteger(entry?.weekday)&&entry.weekday>=0&&entry.weekday<=6?entry.weekday:defaults.weekday,
        monthDay:Number.isInteger(entry?.monthDay)&&entry.monthDay>=0&&entry.monthDay<=31?entry.monthDay:defaults.monthDay,
        lastOccurrence:typeof entry?.lastOccurrence==='string'?entry.lastOccurrence:null
      }];
    }));
  }
  function reviewDueTime(period,entry,range){
    const due=new Date(range.start);
    if(period==='week')due.setDate(due.getDate()+(entry.weekday+6)%7);
    if(period==='month')due.setDate(Math.min(entry.monthDay||range.end.getDate(),range.end.getDate()));
    const [hour,minute]=entry.time.split(':').map(Number);
    due.setHours(hour,minute,0,0);
    return due;
  }
  function renderReviewScheduleSettings(){
    const weekdays=['周日','周一','周二','周三','周四','周五','周六'];
    function options(values,selected){
      return values.map(([value,label])=>`<option value="${value}" ${value===selected?'selected':''}>${label}</option>`).join('');
    }
    $('#reviewScheduleFields').innerHTML=Object.entries(reviewCadences).map(([period,defaults])=>{
      const entry=reviewSchedule[period]||defaults;
      const day=period==='week'
        ?`<label>星期 <select name="week-day">${options(weekdays.map((name,index)=>[index,name]),entry.weekday)}</select></label>`
        :period==='month'
          ?`<label>日期 <select name="month-day">${options([[0,'月末'],...Array.from({length:31},(_,i)=>[i+1,`${i+1} 日`])],entry.monthDay)}</select></label>`:'';
      return `<fieldset><legend>${defaults.label}</legend>
        <label><input name="${period}-enabled" type="checkbox" ${entry.enabled?'checked':''}>启用</label>
        ${day}<label>时间 <input name="${period}-time" type="time" value="${entry.time}" required></label>
      </fieldset>`;
    }).join('');
  }
  function saveReviewSchedule(event){
    event.preventDefault();
    const fields=new FormData(event.currentTarget),now=new Date(Math.floor(Date.now()/60_000)*60_000).toISOString();
    const previous=normalizeReviewSchedule(reviewSchedule);
    const next=Object.fromEntries(Object.keys(reviewCadences).map(period=>{
      const existing=previous[period],enabled=fields.has(`${period}-enabled`),time=fields.get(`${period}-time`);
      const weekday=period==='week'?Number(fields.get('week-day')):null;
      const monthDay=period==='month'?Number(fields.get('month-day')):null;
      const newRule=enabled&&(!existing.enabled||existing.time!==time||
        (period==='week'&&existing.weekday!==weekday)||(period==='month'&&existing.monthDay!==monthDay));
      return [period,{...existing,enabled,time,weekday,monthDay,enabledFrom:newRule?now:existing.enabledFrom}];
    }));
    reviewSchedule=normalizeReviewSchedule(next);
    persistRingsState();
    $('#reviewScheduleSettings').open=false;
    showToast('复盘时间已保存。');
    tickReviewSchedule();
  }
  function pendingReviewTasks(){
    return tasks.filter(task=>task.reviewOccurrence&&Object.hasOwn(reviewCadences,task.reviewOccurrence.period)&&isPinnableTask(task))
      .sort((a,b)=>String(a.reviewOccurrence.dueAt).localeCompare(String(b.reviewOccurrence.dueAt)));
  }
  function renderReviewNavCount(){
    const badge=$('#reviewNavCount');
    if(!badge)return;
    const count=pendingReviewTasks().length;
    badge.textContent=String(count);
    badge.hidden=count===0||!appPreferences.showNavCounts;
  }
  function generateDueReviews(now){
    const generated=[];
    let changed=false;
    for(const [period,defaults] of Object.entries(reviewCadences)){
      const entry=reviewSchedule[period];
      if(!entry?.enabled)continue;
      const range=periodRange(period,now),due=reviewDueTime(period,entry,range);
      if(due>now||due<Date.parse(entry.enabledFrom)||entry.lastOccurrence===range.startISO)continue;
      const id=`review-task-${period}-${range.startISO}`;
      entry.lastOccurrence=range.startISO;
      changed=true;
      if(executionTask(id)||recycleBin.some(item=>item.record?.id===id))continue;
      if(reviewV17Records.some(record=>record.key===`${period}:${range.startISO}:${range.endISO}`&&record.status==='completed'))continue;
      tasks.unshift({id,title:defaults.label,estimate:REVIEW_MINUTES,priority:'medium',kind:'standard',collection:'复盘',
        goalId:null,status:'not_started',done:false,createdAt:now.toISOString(),subtasks:[],executionSessions:[],
        reviewOccurrence:{period,startDate:range.startISO,endDate:range.endISO,dueAt:due.toISOString()}});
      const planId=`plan-${id}`;
      if(!plans.some(plan=>plan.id===planId)){
        plans.push({id:planId,taskId:id,title:defaults.label,type:'task',date:toISO(due),
          start:due.getHours()*60+due.getMinutes(),duration:REVIEW_MINUTES,done:false,meta:'周期复盘'});
      }
      generated.push(defaults.label);
    }
    return {generated,changed};
  }
  function reviewTimerRemaining(task,now=Date.now()){
    const elapsed=(task.executionSessions||[]).filter(session=>Number.isFinite(Date.parse(session.reviewTimerEndsAt))&&Number.isFinite(Date.parse(session.startedAt)))
      .reduce((total,session)=>total+Math.max(0,Math.min(Date.parse(session.closedAt||session.reviewTimerEndsAt),now)-Date.parse(session.startedAt)),0);
    return Math.max(0,REVIEW_MINUTES*60_000-elapsed);
  }
  function renderScheduledReviews(){
    const list=$('#reviewScheduledTasks');
    list.innerHTML=pendingReviewTasks().map(task=>{
      const session=activeExecutionSession(task);
      const running=Boolean(session?.reviewTimerEndsAt);
      const remaining=reviewTimerRemaining(task);
      return `<div class="review-scheduled-row"><strong>${escapeHTML(task.title)}</strong>
        <small>${escapeHTML(task.reviewOccurrence.startDate)} 至 ${escapeHTML(task.reviewOccurrence.endDate)} · 计划 ${formatTaskTime(Date.parse(task.reviewOccurrence.dueAt),true)} · ${REVIEW_MINUTES} 分钟</small>
        ${running?`<span class="review-scheduled-countdown" data-review-countdown="${escapeHTML(task.id)}"></span>
          <button type="button" class="secondary-button" data-review-task="${escapeHTML(task.id)}">打开复盘</button>
          <button type="button" class="secondary-button" data-review-pause="${escapeHTML(task.id)}">暂停</button>`
          :`<button type="button" class="secondary-button" data-review-task="${escapeHTML(task.id)}" ${remaining?'data-review-start':''}>${!remaining?'计时结束 · 继续填写':task.actualStartAt?'继续复盘':'开始 15 分钟复盘'}</button>`}
      </div>`;
    }).join('');
    updateReviewCountdown();
  }
  function updateReviewCountdown(){
    for(const label of $$('[data-review-countdown]')){
      const task=executionTask(label.dataset.reviewCountdown);
      if(!task)continue;
      const seconds=Math.ceil(reviewTimerRemaining(task)/1000);
      label.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
    }
  }
  function openScheduledReview(task,start=false){
    const occurrence=task.reviewOccurrence;
    const key=`${occurrence.period}:${occurrence.startDate}:${occurrence.endDate}`;
    if(start&&quickRunningTasks().some(running=>running.id!==task.id)){
      showToast('请先中断或结束正在执行的任务，再开始复盘。');
      return;
    }
    if(activeModulePage==='review'&&reviewV17Draft?.key!==key&&
      Object.entries(reviewV17CollectDraft()).some(([field,value])=>value!==(reviewV17Draft?.[field]||''))){
      showToast('当前复盘有未保存的内容，请先保存再切换。');
      return;
    }
    reviewV17Period=occurrence.period;
    reviewV17Anchor=fromISO(occurrence.startDate);
    showModulePage('review');
    reviewV17SetTab('cycle');
    if(!start||!isPinnableTask(task)||activeExecutionSession(task))return;
    const remaining=reviewTimerRemaining(task),now=Date.now();
    if(!remaining)return;
    ensureTaskExecutionModel(task);
    const startedAt=new Date(now).toISOString();
    task.executionSessions.push({id:makeId('s'),source:'quick_dispatch',planId:latestTaskPlan(task)?.id||null,
      startedAt,endedAt:null,closedAt:null,timeAccuracy:'exact',reviewTimerEndsAt:new Date(now+remaining).toISOString()});
    task.actualEndAt=null;
    setTaskStatus(task,'in_progress');
    renderAll();
    renderScheduledReviews();
    showToast('已开始复盘计时。');
  }
  function tickReviewSchedule(now=new Date()){
    if(reloadingImportedWorkspace)return;
    const {generated,changed}=generateDueReviews(now);
    let expired=false;
    for(const task of pendingReviewTasks()){
      const session=activeExecutionSession(task),endsAt=Date.parse(session?.reviewTimerEndsAt);
      if(!Number.isFinite(endsAt)||endsAt>now)continue;
      closeExecutionSegment(session,session.reviewTimerEndsAt);
      expired=true;
    }
    if(changed&&!generated.length&&!expired)persistRingsState();
    if(generated.length||expired){
      renderAll();
      if(activeModulePage==='review')renderReviewPage();
      if(['execution','task-management'].includes(activeModulePage))renderExecutionPage();
      if(activeModulePage==='planning')renderPlanningPage();
      if(activeModulePage==='gantt')refreshPlanningTimeline();
      showToast(generated.length?`${generated.join('、')}已生成 15 分钟任务。`:'复盘计时已结束，填写完成后可提交复盘。');
    }
  }
  function reviewV17Load(){
    try{const x=JSON.parse(safeStorageGet(RINGS_REVIEW_KEY)||'{}');reviewV17Records=Array.isArray(x.records)?x.records:[];reviewV17Improvements=Array.isArray(x.improvements)?x.improvements:[];}
    catch(e){reviewV17Records=[];reviewV17Improvements=[];}
  }
  function reviewV17Persist(){safeStorageSet(RINGS_REVIEW_KEY,JSON.stringify({version:1,records:reviewV17Records,improvements:reviewV17Improvements}));}
  function reviewV17ISO(d){const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;}
  function reviewV17Range(){
    return periodRange(reviewV17Period,reviewV17Anchor,$('#reviewV17CustomStart').value,$('#reviewV17CustomEnd').value);
  }
  function periodRange(period,anchor,from,to){
    const a=new Date(anchor);a.setHours(0,0,0,0);let s=new Date(a),e=new Date(a);
    if(period==='week'){const offset=(a.getDay()+6)%7;s.setDate(a.getDate()-offset);e=new Date(s);e.setDate(s.getDate()+6);}
    else if(period==='day'){e=new Date(a);}
    else if(period==='month'){s=new Date(a.getFullYear(),a.getMonth(),1);e=new Date(a.getFullYear(),a.getMonth()+1,0);}
    else {if(from&&to){s=new Date(from+'T00:00:00');e=new Date(to+'T00:00:00');}}
    s.setHours(0,0,0,0);e.setHours(23,59,59,999);return {start:s,end:e,startISO:reviewV17ISO(s),endISO:reviewV17ISO(e)};
  }
  function reviewV17InRange(value,r){if(!value)return false;const d=new Date(value);return !Number.isNaN(d.getTime())&&d>=r.start&&d<=r.end;}
  function reviewV17Esc(s){return escapeHTML(String(s??''));}
  function executionOccupiedMinutes(sessions,start=-Infinity,end=Infinity){
    const ranges=sessions.flatMap(session=>{
      if(session.timeAccuracy==='unknown')return [];
      const a=Math.max(start,Date.parse(session.startedAt));
      const b=Math.min(end,Date.parse(session.endedAt||session.closedAt));
      return Number.isFinite(a)&&Number.isFinite(b)&&b>a?[[a,b]]:[];
    }).sort((a,b)=>a[0]-b[0]);
    let total=0,lastEnd=start;
    for(const [a,b] of ranges){
      if(b<=lastEnd)continue;
      total+=b-Math.max(a,lastEnd);
      lastEnd=b;
    }
    return total/60000;
  }
  function reviewV17Data(r=reviewV17Range()){
    const periodPlans=plans.filter(p=>p.date>=r.startISO&&p.date<=r.endISO);
    const taskPlans=periodPlans.filter(p=>p.type==='task');
    const completedPlans=taskPlans.filter(p=>p.done===true||p.status==='completed');
    const planCancelled=taskPlans.filter(p=>['cancelled','canceled'].includes(p.status));
    const planAbandoned=taskPlans.filter(p=>p.status==='abandoned');
    const validPlans=taskPlans.filter(p=>!['cancelled','canceled','abandoned'].includes(p.status));
    const periodEvents=ringsEventsInRange(r);
    const completedTaskEventIds=new Set(periodEvents.filter(e=>e.entity==='task'&&e.action==='task.status_changed'&&e.toStatus==='completed').map(e=>e.entityId));
    const completedTasks=allExecutionTasks().filter(task=>{
      if(taskStatus(task)!=='completed')return false;
      const end=actualTaskTimes(task).end;
      return completedTaskEventIds.has(String(task.id))||(end!==null&&reviewV17InRange(new Date(end).toISOString(),r));
    });
    const createdTaskEventIds=new Set(periodEvents.filter(e=>e.entity==='task'&&e.action==='task.created').map(e=>e.entityId));
    const createdTasks=tasks.filter(t=>(t.createdAt&&reviewV17InRange(t.createdAt,r))||createdTaskEventIds.has(String(t.id)));
    const goalStageEvents=periodEvents.filter(e=>e.entity==='goal'&&e.action==='goal.stages_changed');
    const taskStatusEvents=periodEvents.filter(e=>e.entity==='task'&&e.action==='task.status_changed');
    const planCompletionEvents=periodEvents.filter(e=>e.entity==='plan'&&e.action==='plan.completion_changed');
    const habitEntryEvents=periodEvents.filter(e=>e.entity==='habit'&&e.action==='habit.entry_added');
    const sessions=allExecutionTasks().flatMap(t=>(t.executionSessions||[]).map(s=>({...s,taskTitle:executionTitle(t),taskId:t.id}))).filter(s=>s.startedAt&&reviewV17InRange(s.startedAt,r));
    const exactSessions=sessions.filter(s=>s.timeAccuracy!=='approx'&&s.timeAccuracy!=='unknown'&&s.actualDurationMin!=null);
    const approxSessions=sessions.filter(s=>s.timeAccuracy==='approx'&&s.actualDurationMin!=null);
    const unknownSessions=sessions.filter(s=>s.timeAccuracy==='unknown'||s.actualDurationMin==null);
    const mins=arr=>arr.reduce((n,s)=>n+Number(s.actualDurationMin||0),0);
    const habitEntries=habits.flatMap(h=>(h.history||[]).filter(x=>x.date>=r.startISO&&x.date<=r.endISO).map(x=>({habit:h.title,value:Number(x.value||0),unit:h.unit,date:x.date})));
    const occupiedMinutes=executionOccupiedMinutes(allExecutionTasks().flatMap(task=>task.executionSessions||[]),Number(r.start),Number(r.end)+1);
    const goalCurrent=goals.map(g=>({id:g.id,title:g.title,progress:goalProgress(g).pct,done:goalProgress(g).done,total:goalProgress(g).total}));
    const plannedMinutes=validPlans.reduce((n,p)=>n+Number(p.duration||0),0);
    return {r,periodPlans,taskPlans,completedPlans,planCancelled,planAbandoned,validPlans,completedTasks,createdTasks,sessions,exactSessions,approxSessions,unknownSessions,exactMinutes:mins(exactSessions),approxMinutes:mins(approxSessions),occupiedMinutes,habitEntries,goalCurrent,plannedMinutes,periodEvents,goalStageEvents,taskStatusEvents,planCompletionEvents,habitEntryEvents};
  }
  function reviewV17Facts(items){
    return `<div class="review-v17-fact-list">${items.map(([a,b])=>`<div class="review-v17-fact"><span>${a}</span><strong>${b}</strong></div>`).join('')}</div>`;
  }
  function reviewV17SetTab(tab){
    $$('[data-review-tab]').forEach(button=>{
      const active=button.dataset.reviewTab===tab;
      button.classList.toggle('active',active);
      button.setAttribute('aria-selected',String(active));
      button.tabIndex=active?0:-1;
    });
    $$('.review-v17-view').forEach(v=>v.classList.toggle('active',v.id===({cycle:'reviewV17Cycle',history:'reviewV17History',improvements:'reviewV17Improvements'}[tab])));
    renderReviewPage();
  }
  function reviewV17PeriodLabel(r){
    const fmt=d=>`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
    return `${fmt(r.start)} — ${fmt(r.end)}`;
  }
  function reviewV17LoadDraft(){
    const r=reviewV17Range();const key=`${reviewV17Period}:${r.startISO}:${r.endISO}`;
    if(reviewV17DraftLoadedKey===key)return;
    reviewV17Draft=reviewV17Records.find(x=>x.key===key)||{key,period:reviewV17Period,startDate:r.startISO,endDate:r.endISO,status:'draft',achievements:'',deviations:'',causes:'',insights:'',nextActions:''};
    const fields={achievements:'reviewV17Achievements',deviations:'reviewV17Deviations',causes:'reviewV17Causes',insights:'reviewV17Insights',nextActions:'reviewV17NextActions'};
    Object.entries(fields).forEach(([k,id])=>{const el=$('#'+id);if(el)el.value=reviewV17Draft[k]||'';});
    reviewV17DraftLoadedKey=key;
    $('#reviewV17DraftState').textContent=reviewV17Draft.status==='completed'?'已完成复盘':reviewV17Draft.updatedAt?'草稿已保存':'未保存';
  }
  function reviewV17CollectDraft(){
    return {achievements:$('#reviewV17Achievements').value,deviations:$('#reviewV17Deviations').value,causes:$('#reviewV17Causes').value,insights:$('#reviewV17Insights').value,nextActions:$('#reviewV17NextActions').value};
  }
  function completeScheduledReview(){
    const range=reviewV17Range();
    const task=pendingReviewTasks().find(candidate=>{
      const occurrence=candidate.reviewOccurrence;
      return occurrence.period===reviewV17Period&&occurrence.startDate===range.startISO;
    });
    if(!task)return false;
    const session=activeExecutionSession(task);
    if(session){
      const endsAt=Date.parse(session.reviewTimerEndsAt);
      const end=Number.isFinite(endsAt)?Math.min(endsAt,Date.now()):Date.now();
      closeExecutionSegment(session,new Date(end).toISOString(),true);
    }
    setTaskStatus(task,'completed');
    const actualEnd=actualTaskTimes(task).end;
    task.actualEndAt=actualEnd===null?null:new Date(actualEnd).toISOString();
    for(const plan of taskPlanList(task))if(!['cancelled','canceled','archived','abandoned'].includes(plan.status))plan.done=true;
    ringsRecordDomainChanges();
    return true;
  }
  function reviewV17Save(complete=false){
    const d=reviewV17CollectDraft(),key=reviewV17Draft?.key;
    const taskCompleted=complete&&completeScheduledReview();
    const data=reviewV17Data();
    let record=reviewV17Records.find(x=>x.key===key);
    if(!record){record={id:makeId('review'),key,period:reviewV17Period,startDate:data.r.startISO,endDate:data.r.endISO,createdAt:new Date().toISOString()};reviewV17Records.unshift(record);}
    Object.assign(record,d,{status:complete?'completed':'draft',updatedAt:new Date().toISOString(),snapshot:{
      taskPlanCount:data.taskPlans.length,completedPlanCount:data.completedPlans.length,validPlanCount:data.validPlans.length,
      planCancelledCount:data.planCancelled.length,planAbandonedCount:data.planAbandoned.length,
      completedTaskCount:data.completedTasks.length,createdTaskCount:data.createdTasks.length,
      plannedMinutes:data.plannedMinutes,exactMinutes:data.exactMinutes,approxMinutes:data.approxMinutes,occupiedMinutes:data.occupiedMinutes,
      exactSessionCount:data.exactSessions.length,approxSessionCount:data.approxSessions.length,unknownSessionCount:data.unknownSessions.length,
      habitEntryCount:data.habitEntries.length,habitActuals:data.habitEntries,goalProgress:data.goalCurrent,eventCount:data.periodEvents.length,taskStatusChangeCount:data.taskStatusEvents.length,planCompletionChangeCount:data.planCompletionEvents.length,goalStageChangeCount:data.goalStageEvents.length,
      eventCount:data.periodEvents.length,taskStatusChangeCount:data.taskStatusEvents.length,
      planCompletionChangeCount:data.planCompletionEvents.length,goalStageChangeCount:data.goalStageEvents.length
    }});
    reviewV17Persist();
    if(taskCompleted)renderAll();
    reviewV17Draft=record;$('#reviewV17DraftState').textContent=complete?'已完成复盘':'草稿已保存';renderReviewPage();showToast(complete?'本周期复盘已完成并保存。':'复盘草稿已保存。');
  }
  function renderReviewPage(){
    if(!$('#reviewV17Period'))return;
    if(activeModulePage==='review')renderScheduledReviews();
    $('#reviewV17Period').value=reviewV17Period;
    $$('#reviewPage .review-v17-custom-date').forEach(el=>el.style.display=reviewV17Period==='custom'?'flex':'none');
    if(reviewV17Period==='custom'){const today=reviewV17ISO(new Date());if(!$('#reviewV17CustomStart').value)$('#reviewV17CustomStart').value=today;if(!$('#reviewV17CustomEnd').value)$('#reviewV17CustomEnd').value=today;}
    const data=reviewV17Data(),r=data.r,label=reviewV17PeriodLabel(r);
    $('#reviewV17PeriodSummary').innerHTML=`<div><div class="review-v17-period-title">${reviewV17Period==='week'?'每周复盘':reviewV17Period==='day'?'每日复盘':reviewV17Period==='month'?'每月复盘':'自定义复盘'}</div><div class="review-v17-period-sub">${label} · 周期数据与复盘结论分开保存</div></div><span class="review-v17-status">${reviewV17Records.find(x=>x.key===`${reviewV17Period}:${r.startISO}:${r.endISO}`)?.status==='completed'?'已完成':'待复盘'}</span>`;
    const required=['reviewV17Achievements','reviewV17Deviations','reviewV17Causes','reviewV17Insights','reviewV17NextActions'];
    const filled=required.filter(id=>$('#'+id)?.value.trim()).length;
    $('#reviewV17Progress').innerHTML=`<i style="width:${filled/required.length*100}%"></i>`;
    $('#reviewV17Kpis').innerHTML=[
      ['周期内完成任务',data.completedTasks.length,'按实际完成时间统计；无完成时间的不猜测'],
      ['计划完成标记',`${data.completedPlans.length} / ${data.validPlans.length}`,'按计划日期读取当前标记；历史变更从 v1.7.1 开始留痕'],
      ['计划投入',formatDurationMinutes(data.plannedMinutes),'来自周期内有效任务 Plan'],
      ['实际占用',formatDurationMinutes(data.occupiedMinutes),'并行重叠时段只计算一次']
    ].map(x=>`<div class="review-v17-kpi"><label>${x[0]}</label><strong>${x[1]}</strong><small>${x[2]}</small></div>`).join('');
    $('#reviewV17TaskFacts').innerHTML=reviewV17Facts([
      ['周期内新建任务',data.createdTasks.length],['周期内完成任务',data.completedTasks.length],
      ['周期内计划数量',data.taskPlans.length],['已完成计划',data.completedPlans.length],
      ['取消计划',data.planCancelled.length],['废弃计划',data.planAbandoned.length],
      ['计划完成率',data.validPlans.length?Math.round(data.completedPlans.length/data.validPlans.length*100)+'%':'暂无可计算数据']
    ]);
    $('#reviewV17TimeFacts').innerHTML=reviewV17Facts([
      ['计划投入',formatDurationMinutes(data.plannedMinutes)],['精确 Session',formatDurationMinutes(data.exactMinutes)],
      ['估算 Session',formatDurationMinutes(data.approxMinutes)],['未记录 Session',data.unknownSessions.length+' 段'],
      ['精确记录段数',data.exactSessions.length+' 段'],['估算记录段数',data.approxSessions.length+' 段']
    ]);
    const habitLines=reviewHabitLines(data);
    $('#reviewV17HabitFacts').innerHTML=habitLines.length?reviewV17Facts(habitLines):'<div class="review-v17-empty">尚未建立习惯。</div>';
    $('#reviewV17GoalFacts').innerHTML=(data.goalCurrent.length?reviewV17Facts(data.goalCurrent.map(g=>[g.title,g.progress===null?`持续目标 · 累计完成 ${g.done} 个阶段 · 待推进 ${g.total-g.done} 个阶段`:`${g.done}/${g.total} 阶段 · 当前 ${g.progress}%（当前状态）`])):'<div class="review-v17-empty">尚未建立目标。</div>')+`<div class="review-v17-fact"><span>本期阶段结构变化</span><strong>${data.goalStageEvents.length} 次</strong></div>`;
    reviewV17LoadDraft();
    $('#reviewV17HistoryList').innerHTML=reviewV17Records.length?reviewV17Records.slice().sort((a,b)=>String(b.startDate).localeCompare(String(a.startDate))).map(x=>`<div class="review-v17-history-item"><div><strong>${x.period==='week'?'每周':x.period==='day'?'每日':x.period==='month'?'每月':'自定义'}复盘 · ${x.startDate} — ${x.endDate}</strong><small>${x.status==='completed'?'已完成':'草稿'} · 更新于 ${x.updatedAt?new Date(x.updatedAt).toLocaleString('zh-CN'):'—'}</small></div><button class="secondary-button" data-review-open="${x.id}">查看 / 编辑</button></div>`).join(''):'<div class="review-v17-empty">还没有历史复盘。完成一次周期复盘后，会在这里形成独立记录。</div>';
    $('#reviewV17ImprovementList').innerHTML=reviewV17Improvements.length?reviewV17Improvements.map(x=>`<div class="review-v17-improvement-item"><div><strong>${reviewV17Esc(x.title)}</strong><small>${reviewV17Esc(x.source||'独立创建')} · ${x.status==='done'?'已完成':x.status==='paused'?'暂缓':'待处理'}</small></div><div><button class="secondary-button" data-improvement-toggle="${x.id}">${x.status==='done'?'重新打开':'标记完成'}</button> <button class="text-action" data-improvement-delete="${x.id}">删除</button></div></div>`).join(''):'<div class="review-v17-empty">暂无改进项。可以从复盘结论中提取行动，持续检查是否落实。</div>';
  }
  function reviewHabitLines(data){
    return habits.map(h=>{
      const entries=data.habitEntries.filter(x=>x.habit===h.title),sum=entries.reduce((n,x)=>n+x.value,0);
      return [h.title,entries.length?`${sum} ${h.unit} · ${entries.length} 条记录`:'本周期暂无记录'];
    });
  }
  function statisticsRange(){
    return periodRange(statisticsPeriod,statisticsAnchor,$('#statisticsCustomStart').value,$('#statisticsCustomEnd').value);
  }
  function renderStatisticsPage(){
    const custom=statisticsPeriod==='custom';
    $('#statisticsPage').querySelectorAll('.review-v17-custom-date').forEach(element=>element.style.display=custom?'flex':'none');
    const today=reviewV17ISO(new Date());
    for(const input of [$('#statisticsCustomStart'),$('#statisticsCustomEnd')]){
      if(custom&&!input.value)input.value=today;
    }
    const r=statisticsRange(),data=reviewV17Data(r),label=reviewV17PeriodLabel(r);
    const habitLines=reviewHabitLines(data);
    $('#reviewV17AnalyticsRange').textContent=label;
    $('#reviewV17AnalyticsKpis').innerHTML=[
      ['计划数量',data.taskPlans.length,'计划记录数，不等于任务数'],
      ['计划完成率',data.validPlans.length?Math.round(data.completedPlans.length/data.validPlans.length*100)+'%':'—','取消与废弃计划不进入分母'],
      ['实际精确投入',formatDurationMinutes(data.exactMinutes),`${data.exactSessions.length} 段`],
      ['习惯记录',data.habitEntries.length+' 条','未记录不等于未执行']
    ].map(x=>`<div class="review-v17-kpi"><label>${x[0]}</label><strong>${x[1]}</strong><small>${x[2]}</small></div>`).join('');
    const dayCount=Math.min(7,Math.max(1,Math.round((r.end-r.start+1)/86400000)));
    const buckets=Array.from({length:dayCount},(_,i)=>{const d=new Date(r.start);d.setDate(d.getDate()+i);const iso=reviewV17ISO(d),ps=data.taskPlans.filter(p=>p.date===iso);return {d,all:ps.length,done:ps.filter(p=>p.done===true||p.status==='completed').length};});
    const max=Math.max(1,...buckets.map(x=>x.all));
    $('#reviewV17DailyChart').innerHTML=buckets.map(x=>`<div class="review-v17-day"><div class="review-v17-day-bars"><i style="height:${Math.max(2,x.all/max*100)}%" title="计划 ${x.all}"></i><i class="done" style="height:${Math.max(2,x.done/max*100)}%" title="完成 ${x.done}"></i></div>${x.d.getMonth()+1}/${x.d.getDate()}</div>`).join('');
    const completedByTag=new Map();
    for(const task of data.completedTasks){
      for(const name of effectiveTaskTags(task)){
        const key=tagKey(name);
        if(!completedByTag.has(key))completedByTag.set(key,{name,ids:new Set()});
        completedByTag.get(key).ids.add(task.id);
      }
    }
    $('#statisticsTaskTags').innerHTML=reviewV17Facts(completedByTag.size
      ?[...completedByTag.values()].sort((a,b)=>b.ids.size-a.ids.size||a.name.localeCompare(b.name,'zh-CN'))
        .map(({name,ids})=>[escapeHTML(name),`${ids.size} 项`])
      :[['暂无带标签的已完成任务','0 项']]);
    $('#reviewV17PlanOutcomes').innerHTML=reviewV17Facts([
      ['按计划完成',data.completedPlans.length],['尚未完成',Math.max(0,data.validPlans.length-data.completedPlans.length)],
      ['取消',data.planCancelled.length],['废弃',data.planAbandoned.length]
    ]);
    $('#reviewV17SessionQuality').innerHTML=reviewV17Facts([
      ['精确记录',data.exactSessions.length+' 段 · '+formatDurationMinutes(data.exactMinutes)],
      ['估算记录',data.approxSessions.length+' 段 · '+formatDurationMinutes(data.approxMinutes)],
      ['未记录 / 不可确认',data.unknownSessions.length+' 段']
    ]);
    $('#reviewV17HabitAnalytics').innerHTML=habitLines.length?reviewV17Facts(habitLines):'<div class="review-v17-empty">暂无习惯数据。</div>';
    const eventNames={'task.created':'新建任务','task.status_changed':'任务状态变化','task.updated':'修改任务','plan.created':'新建计划','plan.completion_changed':'计划完成状态变化','plan.updated':'修改计划','habit.created':'新建习惯','habit.entry_added':'新增习惯记录','habit.entry_updated':'修改习惯记录','habit.updated':'修改习惯','task.session_added':'新增执行 Session','goal.created':'新建目标','goal.stages_changed':'目标阶段变化','goal.updated':'修改目标','candidate.created':'新建候选事项','candidate.updated':'修改候选事项','task.deleted':'删除任务','plan.deleted':'删除计划','habit.deleted':'删除习惯','goal.deleted':'删除目标','candidate.deleted':'删除候选事项'};
    const evs=data.periodEvents.slice().sort((a,b)=>String(b.occurredAt).localeCompare(String(a.occurredAt))).slice(0,30);
    $('#reviewV171EventLog').innerHTML=evs.length?`<div class="review-v17-event-list">${evs.map(e=>`<div class="review-v17-fact"><span>${reviewV17Esc(eventNames[e.action]||e.action)} · ${reviewV17Esc(e.title)}</span><strong>${new Date(e.occurredAt).toLocaleString('zh-CN')}</strong></div>`).join('')}</div><div class="review-v17-empty">仅展示最近 30 条；本地最多保留 1,000 条精简变更事件。</div>`:'<div class="review-v17-empty">本周期暂无 v1.7.1 之后记录的业务变更。升级前的历史状态不会被补造。</div>';
  }
  function shiftStatisticsPeriod(direction){
    const range=statisticsRange();
    const start=new Date(range.start);
    if(statisticsPeriod==='custom'){
      const end=new Date(range.end);
      const days=Math.max(1,Math.round((end-start+1)/86400000));
      start.setDate(start.getDate()+days*direction);
      end.setDate(end.getDate()+days*direction);
      $('#statisticsCustomStart').value=reviewV17ISO(start);
      $('#statisticsCustomEnd').value=reviewV17ISO(end);
    }else if(statisticsPeriod==='month'){
      start.setMonth(start.getMonth()+direction);
    }else{
      start.setDate(start.getDate()+(statisticsPeriod==='week'?7:1)*direction);
    }
    statisticsAnchor=start;
    renderStatisticsPage();
  }
  function reviewV17ChangePeriod(value){
    const old=reviewV17Range();reviewV17Period=value;
    if(value==='week'){reviewV17Anchor=new Date(old.start);reviewV17Anchor.setHours(0,0,0,0);}
    renderReviewPage();
  }
  function reviewV17Shift(direction){
    const r=reviewV17Range();let d=new Date(r.start);
    if(reviewV17Period==='week')d.setDate(d.getDate()+7*direction);
    else if(reviewV17Period==='day')d.setDate(d.getDate()+direction);
    else if(reviewV17Period==='month')d.setMonth(d.getMonth()+direction);
    else d.setDate(d.getDate()+7*direction);
    reviewV17Anchor=d;renderReviewPage();
  }
  reviewV17Load();
  function setPreferenceChoice(name,value){
    const options=$$('input[name="'+name+'"]');
    const choice=options.find(input=>input.value===String(value));
    if(choice)choice.checked=true;
  }
  function loadAppPreferences(){
    let prefs={};try{prefs=JSON.parse(safeStorageGet('rings-app-preferences-v10')||'{}')}catch(e){}
    appPreferences={
      ...prefs,
      weekStart:Number(prefs?.weekStart)===0?0:1,
      defaultEstimate:[25,45,60,90].includes(Number(prefs?.defaultEstimate))?Number(prefs.defaultEstimate):45,
      showNavCounts:prefs?.showNavCounts!==false
    };
    prefs=prefs||{};
    setPreferenceChoice('weekStartSetting',appPreferences.weekStart);
    setPreferenceChoice('defaultEstimateSetting',appPreferences.defaultEstimate);
    setPreferenceChoice('densitySetting',prefs.density||'comfortable');
    $(prefs.showNavCounts===false?'#hideNavCountsSetting':'#showNavCountsSetting').checked=true;
    document.body.classList.toggle('compact-density',prefs.density==='compact');
    $$('.nav-count').forEach(el=>el.style.display=prefs.showNavCounts===false?'none':'');
  }
  function saveAppPreferences(){
    const prefs={
      ...appPreferences,
      weekStart:Number($('[name=weekStartSetting]:checked').value),
      defaultEstimate:Number($('[name=defaultEstimateSetting]:checked').value),
      density:$('[name=densitySetting]:checked').value,
      showNavCounts:$('#showNavCountsSetting').checked
    };
    appPreferences=prefs;
    safeStorageSet('rings-app-preferences-v10',JSON.stringify(prefs));
    document.body.classList.toggle('compact-density',prefs.density==='compact');
    $$('.nav-count').forEach(el=>el.style.display=prefs.showNavCounts?'':'none');
    renderAll();
    showToast('工作台设置已保存。');
  }

  let navigationDraft;
  function renderSettingsConfig(){
    navigationDraft??=structuredClone(navConfig);
    const items=navigationDraft[activeSettingsTab];
    $('#settingsConfigArea').innerHTML=`<div class="settings-add-row"><select id="settingsAddItem"><option value="">添加系统${activeSettingsTab==='sidebar'?'页面':'快捷操作'}…</option>${(activeSettingsTab==='sidebar'?[['home','调度首页'],['candidate','候选事项'],['planning','执行规划'],['review','复盘'],['statistics','统计'],['development','开发地图'],['settings','设置'],['trash','回收站']]:[['capture','快速捕捉'],['resource','收藏资料'],['task','新建任务'],['goal','新建目标'],['habit','新建习惯'],['event','新建日历事件'],['focus','全屏专注'],['help','帮助']]).map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</select><button id="settingsAddButton">＋ 添加入口</button></div>`+items.map((it,i)=>`<div class="settings-row" data-setting-id="${it.id}"><input type="checkbox" data-setting-visible ${it.visible?'checked':''}><span>${activeSettingsTab==='sidebar'?'页面入口':'快捷操作'}</span><input type="text" data-setting-label value="${escapeHTML(it.label)}"><span><select data-setting-icon aria-label="图标"><option>默认</option><option>◷</option><option>✳</option><option>✓</option><option>◎</option><option>↻</option><option>▤</option><option>⚙</option></select> <button data-move-setting="-1" ${i===0?'disabled':''}>↑</button> <button data-move-setting="1" ${i===items.length-1?'disabled':''}>↓</button></span></div>`).join('');
    $$('#settingsConfigArea .settings-row').forEach((row,index)=>{
      const select=$('[data-setting-icon]',row), icon=items[index].icon||'默认';
      if(![...select.options].some(option=>option.value===icon))select.add(new Option(icon,icon));
      select.value=icon;
    });
  }
  function collectSettingsConfig(){
    $$('#settingsConfigArea .settings-row').forEach(row=>{
      const it=navigationDraft[activeSettingsTab].find(x=>x.id===row.dataset.settingId);if(!it)return;
      it.visible=row.querySelector('[data-setting-visible]').checked;it.label=row.querySelector('[data-setting-label]').value.trim()||it.label;it.icon=row.querySelector('[data-setting-icon]').value;
    });
  }
  const defaultSidebarIcons=new Map($$('.nav .nav-item[data-page]').map(button=>[button.dataset.page,$('svg',button)]));
  function sidebarGroup(item){
    return item.group||(['development','settings','trash'].includes(item.id)?'回顾与管理':'工作区');
  }
  function applySidebarConfig(){
    ensureWorkNavigation();
    const nav=$('.nav');
    const work=document.createElement('section');
    work.setAttribute('aria-labelledby','sidebar-work-heading');
    work.innerHTML='<div class="nav-caption" id="sidebar-work-heading">工作区</div><div class="nav-group-card"></div>';
    const card=$('.nav-group-card',work);
    const fixed=document.createDocumentFragment();
    for(const item of navConfig.sidebar.filter(item=>item.visible)){
      const button=document.createElement('button');
      button.type='button';
      button.className='nav-item';
      button.dataset.nav=item.label;
      button.dataset.page=item.id;
      button.title=item.label;
      const icon=document.createElement('span');
      icon.className='nav-config-icon';
      icon.setAttribute('aria-hidden','true');
      const defaultIcon=defaultSidebarIcons.get(item.id);
      if(item.icon&&item.icon!=='默认')icon.textContent=item.icon;
      else if(defaultIcon)icon.append(defaultIcon.cloneNode(true));
      else icon.textContent='◦';
      const label=document.createElement('span');
      label.className='nav-label';
      label.textContent=item.label;
      button.append(icon,label);
      if(item.id==='candidate'){
        const count=document.createElement('span');
        count.className='nav-count';
        count.id='candidateNavCount';
        count.textContent=candidates.filter(candidate=>candidate.status!=='已归档').length;
        if(!appPreferences.showNavCounts)count.style.display='none';
        button.append(count);
      }
      if(item.id==='review'){
        const badge=document.createElement('span');
        badge.id='reviewNavCount';
        badge.className='nav-count';
        badge.hidden=true;
        badge.setAttribute('aria-label','待复盘任务数');
        button.append(badge);
      }
      if(['development','settings','trash'].includes(item.id))fixed.append(button);
      else card.append(button);
    }
    nav.replaceChildren(...(card.childElementCount?[work]:[]));
    $('.sidebar-shortcuts').replaceChildren(fixed);
    renderPinnedItems();
    renderReviewNavCount();
    syncSidebarSelection();
  }
  const compactTopActions=matchMedia('(max-width:1370px)');
  const narrowTopActions=matchMedia('(max-width:920px)');
  compactTopActions.addEventListener('change',applyTopConfig);
  narrowTopActions.addEventListener('change',applyTopConfig);
  function applyTopConfig(){
    const actionDefs={
      capture:['＋',()=>openCreate('candidate',true)],
      resource:['▣',()=>openCreate('candidate',true,'resource',{lockCategory:true})],
      task:['✓',()=>openCreate('task',false)],
      goal:['◎',()=>openCreate('goal',false)],
      habit:['↻',()=>openExecutionEditor('habit')],
      event:['◷',()=>openCreate('event',false)],
      focus:['⛶',()=>setScheduleFocus(!$('.schedule-panel').classList.contains('is-focus'))],
      help:['?',()=>showToast('RINGS 使用帮助：候选事项用于捕捉与判断，执行规划用于拆解与入库，调度首页用于安排时间与执行。')]
    };
    const container=$('#customTopActions');if(!container)return;container.replaceChildren();
    const more=$('#topActionMore'),morePanel=$('.top-action-more-panel',more);
    more.open=false;
    morePanel.replaceChildren();
    const directLimit=narrowTopActions.matches?0:compactTopActions.matches?3:5;
    navConfig.top.filter(x=>x.visible).forEach(x=>{
      const def=actionDefs[x.id];if(!def)return;
      const [defaultIcon,action]=def;
      const button=document.createElement('button');
      button.className='top-custom-action';
      button.dataset.topAction=x.id;
      button.innerHTML=`<span class="top-action-icon" aria-hidden="true">${escapeHTML(x.icon&&x.icon!=='默认'?x.icon:defaultIcon)}</span><span>${escapeHTML(x.label)}</span>`;
      button.title=x.label;
      button.addEventListener('click',()=>{more.open=false;action();});
      (container.childElementCount<directLimit?container:morePanel).append(button);
    });
    more.hidden=morePanel.childElementCount===0;
  }
  // Persist navigation preferences independently from task and candidate records.
  if(!dataHydrated){
    try{const saved=JSON.parse(safeStorageGet('rings-nav-config-v08')||'null');if(saved?.sidebar&&saved?.top)navConfig=saved;}catch(e){}
  }
  const settingsTabs=$$('[data-settings-panel]');
  function selectSettingsTab(tab){
    for(const button of settingsTabs){
      const selected=button===tab;
      button.classList.toggle('active',selected);
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
      document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;
    }
    if(tab?.dataset.settingsPanel==='tags')renderTagLibrary();
  }
  settingsTabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>selectSettingsTab(tab));
    tab.addEventListener('keydown',event=>{
      const count=settingsTabs.length;
      const next={ArrowLeft:(index+count-1)%count,ArrowRight:(index+1)%count,Home:0,End:count-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();
      selectSettingsTab(settingsTabs[next]);
      settingsTabs[next].focus();
    });
  });
  $('#openTopSettings').addEventListener('click',()=>{
    showModulePage('settings');
    selectSettingsTab($('#settings-tab-navigation'));
    $('[data-settings-tab="top"]').click();
    $('#settings-tab-navigation').focus();
  });
  let editingHabitId=null;
  function openExecutionEditor(kind,habit){
    editingHabitId=habit?.id||null;
    newExecKind=kind;
    $('#executionCreateForm').reset();
    $('#executionCreateTypes').hidden=Boolean(habit);
    $('#executionCreateTitle').textContent=habit?'编辑习惯':'添加执行事项';
    $('#execEstimate').value=appPreferences.defaultEstimate;
    $('#newTaskFields').style.display=kind==='task'?'block':'none';
    $('#newHabitFields').style.display=kind==='habit'?'block':'none';
    $$('[data-new-exec-kind]').forEach(button=>button.classList.toggle('active',button.dataset.newExecKind===kind));
    $('#execSubtasks').replaceChildren();
    $('#habitSteps').replaceChildren();
    executionSharedContext.reset(habit);
    showBasicFields('executionCreateForm');
    if(habit){
      $('#execName').value=habit.title;
      $('#execDescription').value=habit.description||'';
      $('#habitFrequency').value=habit.frequency||'每天';
      $('#habitTarget').value=habit.target||1;
      $('#habitUnit').value=habit.unit||'次';
      (habit.steps||[]).forEach(step=>addInlineListRow($('#habitSteps'),step));
    }
    dialogs.open($('#executionCreateBackdrop'));
    $('#execName').focus();
  }
  function openHabitEditor(id){
    const habit=habits.find(item=>item.id===id);
    if(habit)openExecutionEditor('habit',habit);
  }
  $('#addExecutionItem').addEventListener('click',()=>openCreate('task',false));
  $('#addLibraryHabit').addEventListener('click',()=>openExecutionEditor('habit'));
  $$('[data-new-exec-kind]').forEach(b=>b.addEventListener('click',()=>{newExecKind=b.dataset.newExecKind;$('#newTaskFields').style.display=newExecKind==='task'?'block':'none';$('#newHabitFields').style.display=newExecKind==='habit'?'block':'none';$$('[data-new-exec-kind]').forEach(x=>x.classList.toggle('active',x===b));}));
  $('#addExecSubtask').addEventListener('click',()=>addInlineListRow($('#execSubtasks')));
  $('#addHabitStep').addEventListener('click',()=>addInlineListRow($('#habitSteps')));
  $('#executionCreateForm').addEventListener('submit',e=>{e.preventDefault();const title=$('#execName').value.trim();if(!title)return;
    const habit=editingHabitId&&habits.find(item=>item.id===editingHabitId);
    if(editingHabitId&&!habit)return;
    const shared=executionSharedContext.collect();
    if(shared.issue){showToast(shared.issue);return;}
    if(newExecKind==='task'){const deadline=$('#execDeadline').value;tasks.unshift({id:makeId('t'),title,estimate:Number($('#execEstimate').value)||appPreferences.defaultEstimate,priority:$('[name=execPriority]:checked').value,goal:'未分类',collection:'未分类',deadline:deadline?deadline.slice(5).replace('-','月')+'日':'无期限',deadlineAt:deadline||null,note:$('#execDescription').value,...shared,subtasks:$$('#execSubtasks input').map(x=>x.value.trim()).filter(Boolean),kind:'standard',done:false,status:'not_started',executionSessions:[],thoughts:[],statusReason:''});renderAll();showToast('普通任务已创建，进入未安排任务池。');}
    else{
      const values={title,description:$('#execDescription').value,frequency:$('#habitFrequency').value,
        target:Number($('#habitTarget').value)||1,unit:$('#habitUnit').value||'次',
        steps:$$('#habitSteps input').map(input=>input.value.trim()).filter(Boolean),...shared};
      if(habit){Object.assign(habit,values);showToast('习惯已更新。');}
      else{habits.unshift({id:makeId('h'),...values,actual:0,status:'active'});showToast('习惯已创建。');}
    }
    closeModals();renderExecutionPage();
  });
  $('#executionTabs').addEventListener('click',e=>{const b=e.target.closest('[data-exec-filter]');if(!b)return;execFilter=b.dataset.execFilter;$$('[data-exec-filter]').forEach(x=>x.classList.toggle('active',x===b));renderExecutionPage();});
  for(const option of $('#executionStatus').options){
    if(Object.hasOwn(TASK_STATUS_ICONS,option.value))option.textContent=TASK_STATUS_ICONS[option.value]+' '+option.textContent;
  }
  $('#executionSearch').addEventListener('input',renderExecutionPage);$('#executionStatus').addEventListener('change',renderExecutionPage);$('#executionSort').addEventListener('change',event=>{
    if(activeModulePage==='task-management')setTaskOrderMode(event.target.value);
    renderExecutionPage();
  });
  $('#taskManagementPlacement').addEventListener('change',renderExecutionPage);
  $('#taskManagementTag').addEventListener('change',renderExecutionPage);
  $('#executionDetailPane').addEventListener('keydown',event=>{
    if(event.key==='Escape'&&managedDetailOpen&&!$('.modal-backdrop.open')){
      event.stopPropagation();
      closeManagedTaskDetail();
      markManagedTaskSelection();
    }
  });
  $('.execution-workspace').addEventListener('click',e=>{
    const branch=e.target.closest('[data-managed-branch]');
    if(branch){
      const open=branch.getAttribute('aria-expanded')==='false';
      branch.setAttribute('aria-expanded',String(open));
      branch.closest('.managed-tree-branch').lastElementChild.hidden=!open;
      managedTaskBranchState.set(branch.dataset.managedBranch,open);
      return;
    }
    if(e.target.closest('[data-close-managed-task]')){
      closeManagedTaskDetail();
      markManagedTaskSelection();
      return;
    }
    const detailLink=e.target.closest('[data-show-task-detail],[data-open-linked-task]');
    if(detailLink){
      const id=detailLink.dataset.showTaskDetail||detailLink.dataset.openLinkedTask;
      if(activeModulePage==='task-management'){
        selectedExecutionId=id;
        managedDetailOpen=true;
        markManagedTaskSelection();
        $('#executionDetailPane .detail-title')?.focus({preventScroll:true});
      }else showExecutionTask(executionTask(id));
      return;
    }
    const editRow=e.target.closest('[data-edit-planning-task]');
    if(editRow){editPlanningTask(executionTask(editRow.dataset.editPlanningTask));return;}
    const scheduleRow=e.target.closest('[data-plan-planning-task]');
    if(scheduleRow){openPlanningTaskSchedule(executionTask(scheduleRow.dataset.planPlanningTask));return;}
    const addChild=e.target.closest('[data-add-planning-subtask]');
    if(addChild){editPlanningTask(executionTask(addChild.dataset.addPlanningSubtask));return;}
    const schedule=e.target.closest('[data-schedule-work-item],[data-schedule-habit]');
    if(schedule){
      const task=executionTask(schedule.dataset.scheduleWorkItem);
      const habit=habits.find(item=>item.id===schedule.dataset.scheduleHabit);
      if(task)openTaskOnSchedule(task);
      if(habit)openSchedulePool('habits',habit.title,habit.id);
      return;
    }
    const archiveTask=e.target.closest('[data-archive-workspace-task]');
    if(archiveTask){
      const task=tasks.find(item=>item.id===archiveTask.dataset.archiveWorkspaceTask);
      if(!task)return;
      const restoring=taskStatus(task)==='archived';
      if(!restoring&&hasActiveSubtasks(task)){showToast('请先结束正在执行的子任务。');return;}
      if(restoring){
        setTaskStatus(task,task.previousArchiveStatus||'not_started');
        delete task.previousArchiveStatus;delete task.archivedAt;
        $('#executionStatus').value='all';
      }else{
        task.previousArchiveStatus=taskStatus(task);
        setTaskStatus(task,'archived');task.archivedAt=new Date().toISOString();
      }
      renderAll();renderExecutionPage();
      showToast(restoring?'已取消归档。':'任务已归档，保留了原排期和执行记录。');
      return;
    }
    const delTask=e.target.closest('[data-delete-task]');
    if(delTask){openDeleteConfirm('task',delTask.dataset.deleteTask);return;}
    const delHabit=e.target.closest('[data-delete-habit]');
    if(delHabit){openDeleteConfirm('habit',delHabit.dataset.deleteHabit);return;}
    const cancel=e.target.closest('[data-cancel-task]');
    if(cancel){
      const task=tasks.find(item=>item.id===cancel.dataset.cancelTask);
      if(!task||!['not_started','in_progress','blocked'].includes(taskStatus(task)))return;
      if(hasActiveSubtasks(task)){showToast('请先结束正在执行的子任务。');return;}
      if(!confirm(`取消任务「${task.title}」？正在执行的片段会结束，未完成的排期将取消，已有记录会保留。`))return;
      setTaskStatus(task,'cancelled');
      if(!taskStateFilterMatch(task,$('#executionStatus').value))$('#executionStatus').value='cancelled';
      renderAll();renderExecutionPage();
      $('#executionDetailPane [data-reactivate-task]')?.focus();
      showToast('任务已取消，可以重新激活。');
      return;
    }
    const reactivate=e.target.closest('[data-reactivate-task]');
    if(reactivate){const t=tasks.find(x=>x.id===reactivate.dataset.reactivateTask);if(t){
      const wasCancelled=taskStatus(t)==='cancelled';
      setTaskStatus(t,'not_started');t.statusReason='';t.actualEndAt=null;
      if(!wasCancelled)taskPlanList(t).forEach(p=>{p.done=false;delete p.status;});
      if(wasCancelled&&!taskStateFilterMatch(t,$('#executionStatus').value))$('#executionStatus').value='all';
      renderAll();renderExecutionPage();showToast('任务已重新激活。');
    }return;}
    const selected=e.target.closest('[data-select-execution]');
    if(selected&&!e.target.closest('button,input,select,a')){
      selectedExecutionId=selected.dataset.selectExecution;
      $$('#executionList [data-select-execution]').forEach(item=>item.classList.toggle('selected',item===selected));
      renderExecutionDetail(selectedExecutionId);
      return;
    }
    const sourceCandidate=e.target.closest('[data-view-source-candidate]');
    if(sourceCandidate){
      const candidate=candidates.find(item=>item.id===sourceCandidate.dataset.viewSourceCandidate);
      if(!candidate){showToast('找不到来源候选事项，可在回收站查看。');return;}
      candidateFilter=candidateCategory(candidate.category);
      $('#candidateStatus').value=candidate.status||'待整理';
      $('#candidateSearch').value='';
      $('#candidateTagFilter').value='';
      selectedCandidateId=candidate.id;
      showModulePage('candidate');
      return;
    }
    const detailEdit=e.target.closest('[data-detail-edit-task]');
    if(detailEdit){editPlanningTask(executionTask(detailEdit.dataset.detailEditTask));return;}
    const detailEditHabit=e.target.closest('[data-edit-habit]');
    if(detailEditHabit){openHabitEditor(detailEditHabit.dataset.editHabit);return;}
    const done=e.target.closest('[data-toggle-task]');
    if(done){
      const task=executionTask(done.dataset.toggleTask);
      if(task)updateExecutionCompletion(task,taskStatus(task)!=='completed');
      return;
    }
    const edit=e.target.closest('[data-edit-exec-task]');if(edit){openTaskEditModal(edit.dataset.editExecTask);return;}

  });

  $('#focusPauseButton').addEventListener('click',()=>{if(focusActiveSession(getFocusTask()))pauseFocus();else{const t=getFocusTask();if(t)openFocus(t.id);}});
  $('#focusExitButton').addEventListener('click',()=>pauseFocus());
  $('#focusContextToggle').addEventListener('click',()=>$('#focusSide').classList.toggle('open'));
  $('#focusSideClose').addEventListener('click',()=>$('#focusSide').classList.remove('open'));
  $('#focusCompleteButton').addEventListener('click',()=>finishFocusSession('completed'));
  $('#focusBlockedButton').addEventListener('click',()=>{const reason=prompt('阻塞原因（可选）','等待资料 / 决策 / 外部依赖');finishFocusSession('blocked',reason||'');});
  $('#focusCancelButton').addEventListener('click',()=>{const reason=prompt('取消原因（可选）','当前不再需要执行');if(reason!==null)finishFocusSession('cancelled',reason);});
  $('#focusAbandonButton').addEventListener('click',()=>{const reason=prompt('废弃原因（可选）','暂时不继续，但保留记录');if(reason!==null)finishFocusSession('abandoned',reason);});
  $('#focusEditTask').addEventListener('click',()=>{const t=getFocusTask();if(!t)return;pauseFocus();openTaskEditModal(t.id);});
  $('#focusRescheduleTask').addEventListener('click',()=>{const t=getFocusTask();if(!t)return;const pl=latestTaskPlan(t);pauseFocus();openPlanModal(t.id,{},pl?.id||null);});
  $('#focusNewTask').addEventListener('click',()=>{const t=getFocusTask();if(!t)return;openCreate('task',false);focusCreateParentTaskId=t.id;});
  $('#focusNewCandidate').addEventListener('click',()=>{const t=getFocusTask();if(!t)return;openCreate('candidate',true);focusCaptureParentTaskId=t.id;});
  $('#focusCandidateTasks').addEventListener('click',e=>{
    const add=e.target.closest('[data-focus-queue-add]');
    const remove=e.target.closest('[data-focus-queue-remove]');
    const start=e.target.closest('[data-focus-open-next]');
    const current=getFocusTask();if(!current)return;
    current.continuationTaskIds=Array.isArray(current.continuationTaskIds)?current.continuationTaskIds:[];
    if(add){const id=add.dataset.focusQueueAdd;if(!current.continuationTaskIds.includes(id))current.continuationTaskIds.push(id);renderFocusContext();persistRingsState();showToast('已加入当前任务的接续队列。');return;}
    if(remove){current.continuationTaskIds=current.continuationTaskIds.filter(id=>id!==remove.dataset.focusQueueRemove);renderFocusContext();persistRingsState();showToast('已从接续队列移除。');return;}
    if(start){const id=start.dataset.focusOpenNext;current.continuationTaskIds=current.continuationTaskIds.filter(x=>x!==id);pauseFocus();openFocus(id);}
  });
  $('#focusAutoContinue').addEventListener('change',e=>{const t=getFocusTask();if(!t)return;t.autoContinue=e.target.checked;persistRingsState();showToast(t.autoContinue?'已开启完成后自动接续。':'已关闭自动接续。');});
  $('#focusAvailableTasks').addEventListener('click',e=>{const b=e.target.closest('[data-focus-queue-add]');if(!b)return;const t=getFocusTask();if(!t)return;t.continuationTaskIds=Array.isArray(t.continuationTaskIds)?t.continuationTaskIds:[];if(!t.continuationTaskIds.includes(b.dataset.focusQueueAdd))t.continuationTaskIds.push(b.dataset.focusQueueAdd);renderFocusContext();persistRingsState();showToast('已加入当前任务的接续队列。');});
  $('#focusHandoffList').addEventListener('change',e=>{const radio=e.target.closest('input[name="focusHandoffChoice"]');if(!radio)return;focusHandoffSelectedId=radio.value;$$('#focusHandoffList .focus-handoff-option').forEach(x=>x.classList.toggle('selected',x.contains(radio)));$('#focusHandoffStart').disabled=false;});
  $('#focusHandoffStart').addEventListener('click',()=>{const id=focusHandoffSelectedId;if(!id)return;const parent=tasks.find(t=>t.id===focusHandoffParentTaskId);if(parent)parent.continuationTaskIds=(parent.continuationTaskIds||[]).filter(x=>x!==id);closeFocusHandoff();persistRingsState();openFocus(id);});
  $('#focusHandoffEnd').addEventListener('click',closeFocusHandoff);
  $('#focusHandoffClose').addEventListener('click',closeFocusHandoff);
  $('#focusHandoffBackdrop').addEventListener('click',e=>{if(e.target===e.currentTarget)closeFocusHandoff();});
  $('#saveFocusThought').addEventListener('click',()=>{
    const t=getFocusTask(),input=$('#focusThought');
    if(!t||!input.value.trim())return;
    appendTaskThought(t,input.value);input.value='';renderFocusContext();showToast('已记录到当前任务上下文。');
  });
  $('#focusOverlay').addEventListener('click',e=>{
    if(e.target===e.currentTarget)pauseFocus();
  });
  $('#focusOverlay').addEventListener('click',e=>{
    const b=e.target.closest('[data-focus-accuracy]');if(!b)return;
    focusAccuracy=b.dataset.focusAccuracy;
    const s=focusActiveSession(getFocusTask());if(s)s.timeAccuracy=focusAccuracy;
    renderFocusContext();persistRingsState();
  });

  $('#addCandidatePage').addEventListener('click',()=>openCreate('candidate',false,candidateFilter));
  $('#candidateStatusStrip').addEventListener('click',e=>{
    const b=e.target.closest('[data-candidate-status]');if(!b)return;
    $('#candidateStatus').value=b.dataset.candidateStatus;
    renderCandidatePage();
  });
  $('#candidateSort').addEventListener('change',renderCandidatePage);
  $('#candidatePageList').addEventListener('click',e=>{
    const row=e.target.closest('[data-select-candidate]');
    if(row&&!e.target.closest('button:not([data-candidate-select]),input')){
      selectedCandidateId=row.dataset.selectCandidate;
      selectCandidate(selectedCandidateId);
      renderCandidateDetail(selectedCandidateId);
      return;
    }
  });
  $('#candidateDetailPane').addEventListener('click',e=>{
    const edit=e.target.closest('[data-pane-edit-candidate]');if(edit){openCandidateDetail(edit.dataset.paneEditCandidate);return;}
    const arc=e.target.closest('[data-pane-archive-candidate]');if(arc){const c=candidates.find(x=>x.id===arc.dataset.paneArchiveCandidate);if(c)c.status='已归档';persistRingsState();renderCandidatePage();showToast('候选事项已归档。');return;}
    const del=e.target.closest('[data-pane-delete-candidate]');if(del){openDeleteConfirm('candidate',del.dataset.paneDeleteCandidate);return;}
    const conversion=e.target.closest('[data-pane-convert]');
    if(conversion)convertWorkspaceCandidate(conversion.dataset.paneConvert,conversion.dataset.candidateId);
  });
  $('#candidateTabs').addEventListener('click',e=>{
    const button=e.target.closest('[data-candidate-filter]');
    if(!button)return;
    candidateFilter=button.dataset.candidateFilter;
    renderCandidatePage();
  });
  $('#candidateTabs').addEventListener('dblclick',e=>{
    const button=e.target.closest('[data-candidate-filter]');
    if(!button||button.dataset.candidateFilter==='all')return;
    openCreate('candidate',false,button.dataset.candidateFilter);
  });
  $('#candidateSearch').addEventListener('input',renderCandidatePage);
  $('#candidateTagFilter').addEventListener('change',renderCandidatePage);
  $('#candidatePageList').addEventListener('click',e=>{
    const open=e.target.closest('[data-open-candidate]');if(open)openCandidateDetail(open.dataset.openCandidate);
    const arc=e.target.closest('[data-archive-candidate]');if(arc){const c=candidates.find(x=>x.id===arc.dataset.archiveCandidate);if(c)c.status='已归档';renderCandidatePage();}
  });
  $('#selectAllCandidates').addEventListener('change',e=>$$('.candidate-check').forEach(x=>x.checked=e.target.checked));
  $('#bulkArchiveCandidates').addEventListener('click',()=>{const ids=$$('.candidate-check:checked').map(x=>x.value);candidates.forEach(c=>{if(ids.includes(c.id))c.status='已归档';});renderCandidatePage();showToast(`已归档 ${ids.length} 项。`);});
  $('#deleteCandidateDetail').addEventListener('click',()=>{const id=$('#candidateDetailId').value;if(id)openDeleteConfirm('candidate',id);});
  $('#candidateDetailForm').addEventListener('submit',e=>{
    e.preventDefault();
    const c=candidates.find(x=>x.id===$('#candidateDetailId').value);if(!c)return;
    const {checklist,materials,issue}=detailMaterialsEditor.collect();
    if(issue){selectCandidateEditTab(candidateEditTabs[1]);candidateEditTabs[1].focus();showToast(issue);return;}
    c.title=$('#candidateDetailName').value.trim();
    c.category=candidateCategory($('#candidateDetailType').value);
    c.status=$('[name=candidateDetailStatus]:checked',candidateEditForm).value;
    c.context=$('#candidateDetailContext').value.trim();
    c.source=$('#candidateDetailSource').value.trim();
    c.tags=detailTagPicker.collect();
    c.checklist=checklist;
    c.materials=materials;
    selectedCandidateId=c.id;
    closeModals();renderCandidatePage();showToast('候选事项已更新，资料列表已保存。');
  });

  $('#archiveCandidateDetail').addEventListener('click',()=>{const c=candidates.find(x=>x.id===$('#candidateDetailId').value);if(c)c.status='已归档';closeModals();renderCandidatePage();});
  for(const [button,type] of [['Task','task'],['Goal','goal'],['Event','event']]){
    $('#convertCandidate'+button).addEventListener('click',()=>convertWorkspaceCandidate(type));
  }
  $$('[data-settings-tab]').forEach(b=>b.addEventListener('click',()=>{collectSettingsConfig();activeSettingsTab=b.dataset.settingsTab;$$('[data-settings-tab]').forEach(x=>x.classList.toggle('active',x===b));renderSettingsConfig();}));

  const quickEditRows=[
    ['#planningGoalList','data-select-goal',openGoalEditor],
    ['#candidatePageList','data-select-candidate',openCandidateDetail],
    ['#executionList','data-select-execution',id=>{
      if(habits.some(habit=>habit.id===id))openHabitEditor(id);
      else openTaskEditModal(id);
    }],
    ['#poolList','data-task',openTaskEditModal],
    ['#planningUpcoming','data-edit-upcoming',editTimelineRecord]
  ];
  for(const [list,attribute,edit] of quickEditRows){
    $(list).addEventListener('dblclick',event=>{
      if(event.target.closest('button:not([data-candidate-select]),input,select,textarea,a,summary'))return;
      const row=event.target.closest('['+attribute+']');
      if(row)edit(row.getAttribute(attribute));
    });
  }
  $('#reviewV17HistoryList').addEventListener('dblclick',event=>{
    if(event.target.closest('button,a,input'))return;
    event.target.closest('.review-v17-history-item')?.querySelector('[data-review-open]')?.click();
  });
  $('#createPlanningGoal').addEventListener('click',()=>openCreate('goal',false));
  $('#createPlanningDirection').addEventListener('click',()=>openDirectionEditor());
  $('#createDirectionGoal').addEventListener('click',()=>openCreate('goal',false));
  $('#linkDirectionGoal').addEventListener('click',openDirectionGoalLink);
  $('#directionGoalForm').addEventListener('submit',event=>{
    event.preventDefault();
    const direction=directions.find(item=>item.id===directionLinkTarget);
    const goal=goals.find(item=>item.id===$('#directionGoalId').value);
    if(!direction||!goal){
      $('#directionGoalHint').textContent='方向或目标已变更，请重新选择。';
      return;
    }
    ganttContext[goal.id]={...ganttContext[goal.id],directionId:direction.id};
    planningDirection=direction.id;
    viewedStageId=null;
    closeModals();
    revealPlanningGoal(goal);
    $('#linkDirectionGoal').focus();
    showToast(`已将「${goal.title}」关联到「${direction.title}」。`);
  });
  $('#planningTaskStatus').addEventListener('change',renderPlanningPage);
  $('#planningTaskSort').addEventListener('change',event=>{
    setTaskOrderMode(event.target.value);
    renderPlanningPage();
  });
  $$('[data-planning-view]').forEach(button=>button.addEventListener('click',()=>setPlanningView(button.dataset.planningView)));
  $('.planning-direction-pane').addEventListener('click',event=>{
    const choice=event.target.closest('[data-plan-direction]');
    const edit=event.target.closest('[data-edit-direction]');
    if(edit){openDirectionEditor(edit.dataset.editDirection);return;}
    if(!choice)return;
    selectPlanningDirection(choice.dataset.planDirection);
    $$('[data-plan-direction]').find(button=>button.dataset.planDirection===planningDirection)?.focus();
  });
  $('#planningDirectionForm').addEventListener('submit',event=>{
    event.preventDefault();
    const input=$('#planningDirectionName'),title=input.value.trim();
    if(!title){input.focus();return;}
    const edited=directions.find(direction=>direction.id===editingDirectionId);
    const direction=edited||{id:makeId('direction'),createdAt:new Date().toISOString()};
    Object.assign(direction,{title,description:$('#planningDirectionDescription').value.trim(),
      status:$('[name=planningDirectionStatus]:checked').value});
    if(!edited){directions.unshift(direction);planningDirection=direction.id;viewedStageId=null;}
    closeModals();
    renderPlanningPage();
    showToast('方向已保存。');
  });
  function selectPlanningGoal(card){
    selectedGoalId=card.dataset.selectGoal;
    viewedStageId=null;
    $$('#planningGoalList [data-select-goal]').forEach(item=>{
      item.classList.toggle('selected',item===card);
      item.setAttribute('aria-current',String(item===card));
    });
    renderPlanningDetail(selectedGoalId);
  }
  $('#planningGoalList').addEventListener('click',event=>{
    const card=event.target.closest('[data-select-goal]');
    if(card&&!event.target.closest('.planning-order-handle'))selectPlanningGoal(card);
  });
  $('#planningGoalList').addEventListener('keydown',event=>{
    if(!event.target.matches('[data-select-goal]')||!['Enter',' '].includes(event.key))return;
    event.preventDefault();
    selectPlanningGoal(event.target);
  });
  function setPlanningStatusFilter(filter){
    planningFilter=filter;
    $$('#planningTabs [data-planning-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.planningFilter===filter)));
  }
  $$('#planningTabs [data-work-state]').forEach(button=>{
    $('[aria-hidden="true"]',button).textContent=TASK_STATUS_ICONS[button.dataset.workState];
  });
  $('#planningTabs').addEventListener('click',event=>{
    const button=event.target.closest('[data-planning-filter]');
    if(!button)return;
    setPlanningStatusFilter(button.dataset.planningFilter);
    renderPlanningPage();
  });
  $('#planningSearch').addEventListener('input',renderPlanningPage);
  function setPlanningGoalType(type){
    planningGoalType=type;
    $$('#planningTypeFilter [data-goal-type]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.goalType===type)));
  }
  $('#planningTypeFilter').addEventListener('click',event=>{
    const button=event.target.closest('[data-goal-type]');
    if(!button)return;
    setPlanningGoalType(button.dataset.goalType);
    renderPlanningPage();
  });
  $$('[name=goalType]').forEach(input=>input.addEventListener('change',updateGoalTypeFields));
  $('#planningSort').addEventListener('click',event=>{
    const selected=event.target.closest('[data-sort]');
    if(!selected)return;
    setGoalOrderMode(selected.dataset.sort);
    renderPlanningPage();
  });
  function setGoalOrderMode(mode){
    workspaceOrder.goalMode=mode;
    $$('#planningSort [data-sort]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sort===mode)));
  }
  function setStageOrderMode(mode){
    planningStageSort=mode;
    workspaceOrder.stageMode=mode;
  }
  function bindPlanningOrder(root,render){
    let source=null;
    let destination=null;
    function clearDrop(){
      destination?.removeAttribute('data-order-drop');
      destination=null;
    }
    function handle(row){
      return row?.querySelector('.planning-order-handle')?.closest('[data-order-scope]')===row
        ?row.querySelector('.planning-order-handle'):null;
    }
    function sameGroup(row,target){
      return row.dataset.orderScope===target.dataset.orderScope&&row.dataset.orderGroup===target.dataset.orderGroup;
    }
    function visibleRows(sourceRow){
      return $$('[data-order-scope]',root).filter(row=>!row.closest('[hidden]')&&sameGroup(sourceRow,row)&&handle(row));
    }
    function move(row,target,after){
      const scope=row.dataset.orderScope;
      if(row===target||!sameGroup(row,target)||!handle(target))return;
      const id=row.dataset.planningOrder,targetId=target.dataset.planningOrder;
      const visible=visibleRows(row).map(item=>item.dataset.planningOrder);
      let ordered;
      if(scope==='goals'){
        ordered=sortPlanningRecords(goals,scope,workspaceOrder.goalMode);
        setGoalOrderMode('manual');
      }else if(scope.startsWith('stages:')){
        ordered=sortPlanningRecords(getGoalStage(selectedGoalId).goal.stages,scope,planningStageSort);
        setStageOrderMode('manual');
      }else{
        ordered=orderedRecords(allExecutionTasks().filter(task=>taskOrderScope(task)===scope),
          scope,workspaceOrder.taskMode==='manual',automaticTaskOrder);
        setTaskOrderMode('manual');
      }
      const visibleIds=new Set(visible);
      const moved=visible.filter(value=>value!==id);
      moved.splice(moved.indexOf(targetId)+Number(after),0,id);
      workspaceOrder[scope]=ordered.map(record=>visibleIds.has(record.id)?moved.shift():record.id);
      render();
      handle(visibleRows(row).find(item=>item.dataset.planningOrder===id))?.focus({preventScroll:true});
      showToast('顺序已保存。');
    }
    root.addEventListener('dragstart',event=>{
      const grip=event.target.closest('.planning-order-handle');
      if(!grip)return;
      source=grip.closest('[data-order-scope]');
      event.dataTransfer.effectAllowed='move';
      event.dataTransfer.setData('application/x-rings-order',source.dataset.planningOrder);
    });
    root.addEventListener('dragover',event=>{
      const row=event.target.closest('[data-order-scope]');
      clearDrop();
      if(!source||!row||source===row||!sameGroup(source,row)||!handle(row))return;
      event.preventDefault();
      event.dataTransfer.dropEffect='move';
      const rect=($('.planning-stage-summary',row)||row).getBoundingClientRect();
      destination=row;
      row.dataset.orderDrop=event.clientY>=rect.top+rect.height/2?'after':'before';
    });
    root.addEventListener('drop',event=>{
      if(!source||!destination||!destination.contains(event.target))return;
      event.preventDefault();
      const target=destination;
      const after=target.dataset.orderDrop==='after';
      clearDrop();
      move(source,target,after);
      source=null;
    });
    root.addEventListener('dragend',()=>{source=null;clearDrop();});
    root.addEventListener('keydown',event=>{
      if(!event.target.matches('.planning-order-handle')||!['ArrowUp','ArrowDown'].includes(event.key))return;
      event.preventDefault();
      const row=event.target.closest('[data-order-scope]');
      const rows=visibleRows(row);
      const after=event.key==='ArrowDown';
      const target=rows[rows.indexOf(row)+(after?1:-1)];
      if(target)move(row,target,after);
    });
  }
  bindPlanningOrder($('#planningGoalList'),renderPlanningPage);
  bindPlanningOrder($('#planningDetailPane'),renderPlanningPage);
  bindPlanningOrder($('#executionList'),renderExecutionPage);

  $('#planningDetailPane').addEventListener('keydown',event=>{
    const menu=event.target.closest('.planning-goal-menu[open]');
    if(!menu||event.key!=='Escape')return;
    event.preventDefault();
    event.stopPropagation();
    menu.open=false;
    $('summary',menu).focus();
  });
  document.addEventListener('click',event=>{
    const menu=$('#planningDetailPane .planning-goal-menu[open]');
    if(menu&&!menu.contains(event.target))menu.open=false;
  });
  function setPlanningStageStatus(stage,status){
    stage.status=status;
    stage.done=status==='completed';
    renderPlanningPage();
  }
  $('#executionList').addEventListener('change',event=>{
    const checkbox=event.target.closest('[data-task-completion]');
    if(!checkbox)return;
    const task=executionTask(checkbox.dataset.taskCompletion);
    if(task&&!updateExecutionCompletion(task,checkbox.checked))checkbox.checked=taskStatus(task)==='completed';
  });
  $('#planningDetailPane').addEventListener('change',event=>{
    const checkbox=event.target.closest('[data-task-completion]');
    if(checkbox){
      const task=executionTask(checkbox.dataset.taskCompletion);
      if(!task)return;
      if(!updateExecutionCompletion(task,checkbox.checked))checkbox.checked=taskStatus(task)==='completed';
      else $(`[data-task-completion="${CSS.escape(task.id)}"]`,$('#planningDetailPane'))?.focus({preventScroll:true});
      return;
    }
    const select=event.target.closest('[data-change-stage-status]');
    if(!select||!Object.hasOwn(stageStatusLabels,select.value))return;
    const id=select.dataset.changeStageStatus;
    const {goal,stage}=getGoalStage(selectedGoalId,id);
    if(!stage)return;
    setPlanningStageStatus(stage,select.value);
    $(`[data-change-stage-status="${CSS.escape(id)}"]`,$('#planningDetailPane'))?.focus({preventScroll:true});
    const status=stageDisplayState(goal,stage);
    showToast(status===stage.status?`阶段已设为「${stageStatusLabels[status]}」。`:'阶段还有进行中或已完成的任务，仍显示「进行中」。');
  });
  let pendingLinkedTaskClick,pendingStageClick;
  function editPlanningTask(task){
    if(!task)return;
    const parent=parentOfSubtask(task);
    if(parent)openTaskEditModal(parent.id,task.id);
    else openTaskEditModal(task.id);
  }
  function closePlanningSubtaskForm(form){
    const trigger=$('[data-add-planning-subtask]',form.parentElement);
    form.remove();
    trigger.setAttribute('aria-expanded','false');
    return trigger;
  }
  function openPlanningSubtaskForm(trigger){
    const current=$('.planning-subtask-form',$('#planningDetailPane'));
    if(current&&closePlanningSubtaskForm(current)===trigger)return;
    const form=document.createElement('form');
    form.className='planning-subtask-form';
    form.innerHTML=`<input name="title" required maxlength="160" aria-label="子任务名称" placeholder="输入子任务名称">
      <button type="submit" class="primary-button">添加</button>
      <button type="button" class="secondary-button" data-cancel-planning-subtask>取消</button>`;
    trigger.setAttribute('aria-expanded','true');
    trigger.closest('.planning-task-row').append(form);
    $('input',form).focus();
  }
  $('#planningDetailPane').addEventListener('submit',event=>{
    const form=event.target.closest('.planning-subtask-form');
    if(!form)return;
    event.preventDefault();
    const input=$('input',form);
    const title=input.value.trim();
    if(!title){input.value='';input.reportValidity();return;}
    const id=$('[data-add-planning-subtask]',form.parentElement).dataset.addPlanningSubtask;
    const parent=tasks.find(task=>task.id===id);
    if(!parent){closePlanningSubtaskForm(form);return;}
    parent.subtasks=[...taskSubtasks(parent),buildTaskSubtask(parent,title)];
    renderAll();
    renderPlanningPage();
    $(`[data-add-planning-subtask="${CSS.escape(id)}"]`,$('#planningDetailPane'))?.focus({preventScroll:true});
    showToast('子任务已添加。');
  });
  $('#planningDetailPane').addEventListener('keydown',event=>{
    const form=event.target.closest('.planning-subtask-form');
    if(!form||event.key!=='Escape'||event.isComposing)return;
    event.preventDefault();
    event.stopPropagation();
    closePlanningSubtaskForm(form).focus({preventScroll:true});
  });
  $('#planningDetailPane').addEventListener('dblclick',event=>{
    const stage=event.target.closest('[data-view-stage]');
    if(stage){clearTimeout(pendingStageClick);openStageEditor(selectedGoalId,stage.dataset.viewStage);return;}
    const button=event.target.closest('[data-open-linked-task]');
    if(!button)return;
    clearTimeout(pendingLinkedTaskClick);
    editPlanningTask(executionTask(button.dataset.openLinkedTask));
  });
  $('#planningDetailPane').addEventListener('click',e=>{
    const action=e.target.closest('button');
    if(!action)return;
    if(action.dataset.deleteTask){openDeleteConfirm('task',action.dataset.deleteTask);return;}
    if(action.dataset.planPlanningTask){
      clearTimeout(pendingLinkedTaskClick);
      const task=executionTask(action.dataset.planPlanningTask);
      if(task)openPlanningTaskSchedule(task);
      return;
    }
    if(action.dataset.quickStart){clearTimeout(pendingLinkedTaskClick);return;}
    if(action.hasAttribute('data-cancel-planning-subtask')){
      closePlanningSubtaskForm(action.closest('form')).focus({preventScroll:true});
      return;
    }
    if(action.dataset.addPlanningSubtask){
      clearTimeout(pendingLinkedTaskClick);
      openPlanningSubtaskForm(action);
      return;
    }
    if(action.dataset.editPlanningTask){
      clearTimeout(pendingLinkedTaskClick);
      editPlanningTask(executionTask(action.dataset.editPlanningTask));
      return;
    }
    const menu=action.closest('.planning-goal-menu');
    if(menu){$('summary',menu).focus();menu.open=false;}
    if(action.dataset.stageSort){
      setStageOrderMode(action.dataset.stageSort);
      renderPlanningPage();
      $(`[data-stage-sort="${planningStageSort}"]`)?.focus();
      return;
    }
    if(action.dataset.pinPlanningStage){
      const {goal:owner,stage:target}=getGoalStage(selectedGoalId,action.dataset.pinPlanningStage);
      if(!canPinStage(owner,target))return;
      const pinned=target.sidebarPinned!==true;
      if(pinned)target.sidebarPinned=true;
      else delete target.sidebarPinned;
      persistRingsState();
      renderPlanningDetail(selectedGoalId);
      $(`[data-pin-planning-stage="${CSS.escape(target.id)}"]`,$('#planningDetailPane'))?.focus();
      showToast(pinned?'阶段已添加到挂起事项。':'已取消挂起。');
      return;
    }
    if(action.dataset.newStageTask){
      const placement=getGoalStage(selectedGoalId,action.dataset.newStageTask);
      if(!placement.stage)return;
      openCreate('task',false);
      refreshGoalOptions(placement.goal.id,placement.stage.id);
      return;
    }
    if(action.dataset.planningSource){openCandidateDetail(action.dataset.planningSource);return;}
    if(action.id==='planningEditGoal'){openGoalEditor(selectedGoalId);return;}
    if(action.id==='addPlanningStage'){openStageEditor(selectedGoalId);return;}
    if(action.dataset.editPlanningStage){openStageEditor(selectedGoalId,action.dataset.editPlanningStage);return;}
    if(action.dataset.viewStage){
      clearTimeout(pendingStageClick);
      if(e.detail>1)return;
      const show=()=>{
        if(!action.isConnected||!$('#planningPage').classList.contains('active'))return;
        const stageId=action.dataset.viewStage;
        viewedStageId=viewedStageId===stageId?null:stageId;
        renderPlanningDetail(selectedGoalId);
        $(`[data-view-stage="${CSS.escape(stageId)}"]`,$('#planningDetailPane'))?.focus({preventScroll:true});
      };
      if(e.detail===0||e.target.closest('[data-stage-chevron]'))show();
      else pendingStageClick=setTimeout(show,520);
      return;
    }
    if(action.dataset.stageCommand){
      const id=action.closest('[data-planning-order]').dataset.planningOrder;
      const {goal:owner,stage:target}=getGoalStage(selectedGoalId,id);
      if(!target)return;
      const command=action.dataset.stageCommand;
      if(command==='delete')deletePlanningStage(owner.id,target.id);
      if(command==='link')openStageLink(owner,target);
      if(command==='complete'){
        setPlanningStageStatus(target,target.done?'in_progress':'completed');
        $(`[data-planning-order="${CSS.escape(id)}"] [data-stage-command="complete"]`,$('#planningDetailPane'))?.focus({preventScroll:true});
      }
      return;
    }
    if(action.dataset.unlinkStageTask){
      const stageId=action.closest('[data-planning-order]').dataset.planningOrder;
      const {goal,stage}=getGoalStage(selectedGoalId,stageId);
      const task=stage&&stageTasks(goal,stage).find(item=>item.id===action.dataset.unlinkStageTask);
      if(task){assignTaskPlacement(task,goal.id,'');renderPlanningPage();showToast('任务已移回目标。');}
      return;
    }
    const linkedTask=e.target.closest('[data-open-linked-task]');
    if(linkedTask){
      const task=executionTask(linkedTask.dataset.openLinkedTask);
      if(!task)return;
      clearTimeout(pendingLinkedTaskClick);
      if(e.detail>1)return;
      const show=()=>{
        if(!linkedTask.isConnected||!$('#planningPage').classList.contains('active'))return;
        showExecutionTask(task);
        if(!task.parentTaskId)$('#executionDetailPane .detail-title')?.focus();
      };
      if(e.detail===0)show();
      else pendingLinkedTaskClick=setTimeout(show,520);
      return;
    }
    const del=e.target.closest('[data-delete-goal]');if(del){openDeleteConfirm('goal',del.dataset.deleteGoal);return;}

    if(e.target.id==='planningMarkGoal'){const g=goals.find(x=>x.id===selectedGoalId);if(g){const end=goalTypeOf(g)==='ongoing'?'已归档':'已完成';g.status=g.status===end?'进行中':end;renderPlanningPage();}return;}
    if(e.target.id==='planningCreateTask'){
      const g=goals.find(x=>x.id===selectedGoalId);
      if(g){
        openCreate('task',false);
        $('#createName').value=g.title+' - ';
        $('#createNote').value='关联目标：'+g.title;
        refreshGoalOptions(g.id);
      }
      return;
    }
  });
  $('#reviewV17Period').addEventListener('change',e=>reviewV17ChangePeriod(e.target.value));
  $('#reviewV17Prev').addEventListener('click',()=>reviewV17Shift(-1));
  $('#reviewV17Next').addEventListener('click',()=>reviewV17Shift(1));
  $('#reviewV17CustomStart').addEventListener('change',renderReviewPage);
  $('#reviewV17CustomEnd').addEventListener('change',renderReviewPage);
  $('#statisticsPeriod').addEventListener('change',event=>{
    statisticsPeriod=event.target.value;
    renderStatisticsPage();
  });
  $('#statisticsPrev').addEventListener('click',()=>shiftStatisticsPeriod(-1));
  $('#statisticsNext').addEventListener('click',()=>shiftStatisticsPeriod(1));
  $('#statisticsCustomStart').addEventListener('change',renderStatisticsPage);
  $('#statisticsCustomEnd').addEventListener('change',renderStatisticsPage);
  const developmentChanges=[
    {
      id:'execution-planning-intake',kind:'changed',date:'2026-11-23',title:'执行规划 · 任务拆解与入库',page:'planning',action:'打开执行规划',
      before:{summary:'目标拆解与任务管理分在两个入口',rows:['规划 ／ 目标与阶段','执行管理 ／ 普通任务与习惯','调度首页 ／ 时间轴']},
      after:{summary:'在执行规划拆解入库，从调度首页安排时间',rows:['执行规划 ／ 目标拆解 · 任务库 · 甘特图','调度首页 ／ 未安排 · 已安排 · 已中断 · 习惯'],highlight:0},
      steps:[
        ['需求','将执行规划的重点放在任务拆解与入库。'],
        ['修改','合并导航与任务库。普通任务及子任务通过调度首页排期、开始、中断或继续，任务库保留归属、拆解与历史记录。'],
        ['验收','使用隔离工作台走查阶段入库、子任务排期与改期、中断续做、甘特跳转及重新加载。']
      ]
    },
    {
      id:'planning-stage-rows-selection',kind:'changed',date:'2026-11-22',title:'规划 · 连续阶段行与目标选中标记',page:'planning',action:'打开规划',
      before:{summary:'两列阶段共用行高，选中目标和进行中颜色接近',rows:['阶段一 ／ 阶段二','较短阶段下方留白','多个蓝色目标卡片']},
      after:{summary:'阶段逐行排列，选中目标有独立标记',rows:['阶段信息 ／ 任务清单','阶段信息 ／ 任务清单','绿色选中底色 ／ 已选标签'],highlight:2},
      steps:[
        ['反馈','阶段任务数量不同时出现大块留白，目标选中状态也不明显。'],
        ['修改','阶段摘要与任务放在同一行，选中目标以独立底色、描边和文字标识。筛选结果改变时，标记与详情同时更新。']
      ]
    },
    {
      id:'planning-parallel-stages',kind:'changed',date:'2026-11-22',title:'规划 · 阶段等宽并排与目标信息恢复',page:'planning',action:'打开规划',
      before:{summary:'第一个进行中阶段独占一行，目标卡片只显示简略信息',rows:['当前阶段 ／ 通栏','其他阶段 ／ 并排','目标 ／ 名称、状态、简要进度']},
      after:{summary:'所有阶段等宽显示，保留完整目标摘要',rows:['阶段 ／ 阶段','目标 ／ 类型、优先级、日期、标签和进度'],highlight:0},
      steps:[
        ['反馈','可以并行推进多个阶段，目标类型和优先级等信息需要保留。'],
        ['修改','阶段按当前排序等宽排列，各自显示任务。恢复目标卡片的类型、优先级、日期、说明、标签和进度。']
      ]
    },
    {
      id:'planning-current-stage-workspace',kind:'changed',date:'2026-11-22',title:'规划 · 当前阶段置顶与任务外显',page:'planning',action:'打开规划',
      before:{summary:'阶段任务需要逐个展开查看',rows:['目标列表','阶段卡片 ／ 展开后查看任务']},
      after:{summary:'当前阶段置顶，其他阶段也直接显示任务与子任务',rows:['紧凑目标栏 ／ 页头发展方向','当前阶段 ／ 任务勾选','其他阶段 ／ 已有任务与子任务'],highlight:1},
      steps:[
        ['方案确认','采用方案 4，突出当前阶段并保留其他阶段的任务。'],
        ['修改','方向提升到页头，目标栏只保留切换信息。阶段直接显示任务与子任务，并复用待办勾选。']
      ]
    },
    {
      id:'planning-compact-goals-direction',kind:'changed',date:'2026-11-22',title:'规划 · 窄目标栏和发展方向筛选',page:'planning',action:'打开规划',
      before:{summary:'目标列表占用较多宽度，方向栏横跨整个页面',rows:['发展方向 ／ 通栏','较宽目标列表 ／ 阶段详情']},
      after:{summary:'发展方向并入目标栏，阶段详情获得更多空间',rows:['窄目标栏 ／ 发展方向与目标筛选','宽详情栏 ／ 目标与阶段操作'],highlight:1},
      steps:[
        ['需求','缩窄目标卡片并优化发展方向栏。'],
        ['修改','收窄左栏，将方向筛选及管理集中到目标列表顶部。保留少量方向直选及较多方向时搜索。']
      ]
    },
    {
      id:'pinned-task-todo',kind:'changed',date:'2026-11-22',title:'挂起事项 · 待办勾选',page:'execution',action:'打开执行管理',
      before:{summary:'挂起区可以查看任务状态并跳到详情',rows:['任务或子任务 ／ 状态图标 ／ 打开详情']},
      after:{summary:'可直接完成任务或恢复待办',rows:['勾选框 ／ 任务或子任务 ／ 打开详情','勾选完成 ／ 取消勾选恢复待办'],highlight:1},
      steps:[
        ['需求','在挂起事项里像待办一样快速更改任务完成状态。'],
        ['修改','添加可点击的勾选框，与执行管理共用任务完成及恢复流程。']
      ]
    },
    {
      id:'pin-tasks-and-children',kind:'new',date:'2026-11-22',title:'侧栏 · 挂起任务与查看子任务',page:'execution',action:'打开执行管理',
      before:{summary:'侧栏只挂起阶段并提供快速新增',rows:['挂起阶段 ／ 事项名称 ／ 添加']},
      after:{summary:'侧栏可挂起阶段、任务和子任务',rows:['阶段 ／ 关联任务 ／ 子任务','任务 ／ 子任务'],highlight:0},
      steps:[
        ['需求','挂起任务，并能看到挂起事项下现有的任务和子任务。'],
        ['实现','阶段和任务共用侧栏区域，任务树显示当前状态，可点击跳到对应详情。']
      ]
    },
    {
      id:'planning-stage-task-state',kind:'changed',date:'2026-11-22',title:'规划 · 阶段跟随任务状态',page:'planning',action:'打开规划',
      before:{summary:'阶段只显示手动状态',rows:['底层任务已开始 ／ 阶段仍显示未开始']},
      after:{summary:'有关联任务进行中或已完成时，未开始阶段显示进行中',rows:['任务进行中或已完成 ／ 阶段进行中 ／ 可挂起','手动受阻和已完成仍有效'],highlight:0},
      steps:[
        ['需求','阶段可反映底层任务的推进情况。'],
        ['修改','规划卡片、挂起区、持续目标摘要和甘特图共用同一阶段显示规则。']
      ]
    },
    {
      id:'planning-stage-status-switch',kind:'changed',date:'2026-11-22',title:'规划 · 子阶段快速切换状态',page:'planning',action:'打开规划',
      before:{summary:'中间状态需要打开阶段编辑',rows:['阶段卡片 ／ 状态标签','完成 ／ 重开 ／ 编辑']},
      after:{summary:'卡片上的状态可直接切换',rows:['阶段卡片 ／ 未开始、进行中、受阻、已完成','同步进度、状态色和挂起入口'],highlight:0},
      steps:[
        ['需求','可以直接在子阶段卡片上快速切换状态。'],
        ['修改','状态徽标改为下拉选择，沿用阶段编辑的四种状态与保存流程。']
      ]
    },
    {
      id:'task-interrupt-resume',kind:'changed',date:'2026-11-22',title:'执行管理 · 中断与继续任务',page:'execution',action:'打开执行管理',
      before:{summary:'暂停后仍显示进行中，入口写着立即开始',rows:['任务卡片 ／ 查看执行','在调度中暂停']},
      after:{summary:'任务卡片可中断，并从已中断状态继续',rows:['进行中 ／ 中断','已中断 ／ 继续 ／ 新执行片段'],highlight:1},
      steps:[
        ['需求','任务执行中可中断，稍后从原任务继续。'],
        ['修改','复用执行片段，在卡片和详情提供中断、继续和已中断筛选。']
      ]
    },
    {
      id:'work-state-style',kind:'changed',date:'2026-11-22',title:'规划与执行 · 统一状态和筛选样式',page:'planning',action:'打开规划',
      before:{summary:'规划状态使用同一种浅色徽标，筛选项缺少分组',rows:['状态选项 ／ 类型选项','排序 ／ 搜索']},
      after:{summary:'状态颜色和图标复用执行管理的规则',rows:['状态组 ／ 类型组','排序组 ／ 搜索','目标与阶段的状态色条和徽标'],highlight:2},
      steps:[
        ['需求','统一状态卡片的颜色、图标与筛选分区。'],
        ['修改','规划和执行管理共用状态色板和图标，规划分开呈现状态、类型与排序。']
      ]
    },
    {
      id:'planning-inline-stage',kind:'changed',date:'2026-11-22',title:'规划工作区 · 原位展开阶段',page:'planning',action:'打开规划',
      before:{summary:'阶段详情替换目标详情，视图切换独占一行',rows:['规划工作区','规划视图 ／ 列表视图 ／ 甘特图','目标列表 ／ 目标或阶段详情']},
      after:{summary:'页头直接切换视图，阶段在目标详情中原位展开',rows:['规划工作区 ／ 列表、甘特图 ／ 新建目标','目标详情 ／ 子阶段 ／ 阶段任务'],highlight:1},
      steps:[
        ['方案确认','采用方案 2，保留目标上下文，在阶段行内展开任务。'],
        ['修改','加宽详情区，将视图切换收进页头，并把阶段常用操作放在任务清单旁。'],
        ['反馈调整','操作直接显示在每张阶段卡片上，收起时也可加任务、关联、挂起、编辑、完成与删除。']
      ]
    },
    {
      id:'pinned-stages',kind:'new',date:'2026-11-22',title:'工作区导航 · 挂起阶段与快速添加任务',page:'planning',action:'打开规划',
      before:{summary:'在规划中打开阶段才能创建关联任务',rows:['规划 ／ 目标 ／ 阶段','新建任务表单']},
      after:{summary:'进行中的阶段可挂起到侧栏',rows:['挂起阶段 ／ 事项名称 ／ 添加','任务自动关联目标和阶段'],highlight:0},
      steps:[
        ['需求','在导航划出挂起阶段区域，快速新增任务时只填事项名称。'],
        ['实现','规划页提供挂起入口，侧栏用任务默认值创建关联的未安排任务。']
      ]
    },
    {
      id:'review-statistics-split',kind:'changed',date:'2026-11-22',title:'复盘与统计 · 拆分为两个页面',page:'statistics',action:'打开统计',
      before:{summary:'复盘与统计共用一个入口',rows:['工作区 ／ 复盘与统计','周期复盘 ／ 数据分析 ／ 历史复盘 ／ 改进追踪'],highlight:0},
      after:{summary:'工作区提供独立的复盘和统计入口',rows:['复盘 ／ 周期复盘、历史复盘、改进追踪','统计 ／ 数据分析、业务变更记录'],highlight:1},
      steps:[
        ['需求','将复盘和统计拆开。'],
        ['修改','统计移出复盘标签页，保留原有统计口径并使用独立周期。复盘沿用已有历史记录。']
      ]
    },
    {
      id:'planning-overview',kind:'changed',date:'2026-11-22',title:'规划 · 统计区上移',page:'planning',action:'打开规划',
      before:{summary:'统计位于视图切换栏下方',rows:['规划工作区','列表视图 ／ 甘特图','统计卡片'],highlight:2},
      after:{summary:'统计与标题和新建入口同排',rows:['规划工作区 ／ 统计卡片 ／ 新建目标','列表视图 ／ 甘特图'],highlight:0},
      steps:[
        ['需求','根据标注截图，将规划页的四张统计卡片移到页头。'],
        ['返工','首版出现重复统计容器和可见换行字符。按补充截图重新定位，并清除误插入的内容。'],
        ['验收','浏览器核对宽屏同排、窄屏换行，以及列表与甘特图切换后仍显示四张卡片。']
      ]
    },
    {
      id:'execution-overview',kind:'changed',date:'2026-11-22',title:'执行管理 · 统计区上移',page:'execution',action:'打开执行管理',
      before:{summary:'统计位于筛选栏下方',rows:['执行管理 ／ 添加执行事项','分类与筛选','统计卡片'],highlight:2},
      after:{summary:'五张卡片移到标题和添加入口之间',rows:['执行管理 ／ 统计卡片 ／ 添加执行事项','分类与筛选'],highlight:0},
      steps:[
        ['需求','将规划页的页头布局应用到执行管理。'],
        ['修改','复用页头布局。执行管理有五张卡片，空间不足时提前换行。'],
        ['验收','浏览器核对宽屏与窄屏的统计位置，并验证切换到「习惯」后仍保留五张卡片。']
      ]
    },
    {
      id:'review-navigation',kind:'changed',date:'2026-11-22',title:'复盘与统计 · 移入工作区',page:'review',action:'打开复盘',
      before:{summary:'复盘入口位于回顾与管理',rows:['工作区 ／ 执行管理','回顾与管理 ／ 复盘与统计'],highlight:1},
      after:{summary:'复盘入口与日常工作页面同组',rows:['工作区 ／ 执行管理 ／ 复盘与统计','回顾与管理 ／ 开发地图 ／ 设置 ／ 回收站'],highlight:0},
      steps:[
        ['需求','把「复盘与统计」移到左侧「工作区」。'],
        ['修改','新导航默认排在「执行管理」之后。旧配置迁移时沿用已有名称和可见性。']
      ]
    },
    {
      id:'development-map',kind:'new',date:'2026-11-22',title:'回顾与管理 · 开发地图',
      before:{summary:'工作台还没有专门的开发记录入口',rows:['回顾与管理','复盘与统计 ／ 设置 ／ 回收站']},
      after:{summary:'在工作台内查看 RINGS 的开发过程',rows:['回顾与管理 ／ 开发地图','变更清单 ／ 前后对照 ／ 过程与验收'],highlight:1},
      steps:[
        ['需求','在 RINGS 内回顾程序本身的新增功能、修改和开发经过。'],
        ['初版','加入开发地图入口，按新增和修改筛选，支持跳转相关模块。'],
        ['方案确认','对比模块地图、开发时间线和前后对照三版界面，选定方案 3。'],
        ['实现','用变更清单和前后对照替换初版卡片列表，补入反馈、返工和验收经过。']
      ]
    }
  ];
  let developmentFilter='all';
  let selectedDevelopment=developmentChanges[0].id;
  function renderDevelopmentMap(){
    const visible=developmentChanges.filter(change=>developmentFilter==='all'||change.kind===developmentFilter);
    const current=visible.find(change=>change.id===selectedDevelopment)||visible[0];
    selectedDevelopment=current?.id;
    const kindLabel={new:'新增',changed:'修改'};
    $('#developmentEntries').innerHTML=visible.map(change=>`
      <button type="button" class="development-map-entry" data-development-entry="${escapeHTML(change.id)}" aria-pressed="${change===current}">
        <strong>${escapeHTML(change.title)}</strong><small>${kindLabel[change.kind]} · <time datetime="${escapeHTML(change.date)}">${escapeHTML(change.date)}</time></small>
      </button>`).join('');
    if(!current){
      $('#developmentDetail').textContent='暂无符合条件的开发记录。';
      return;
    }
    const comparison=(title,side)=>`<section class="development-map-side">
      <h3>${title}</h3><p>${escapeHTML(side.summary)}</p>
      <div class="development-map-wire">${side.rows.map((row,index)=>`<div${index===side.highlight?' data-highlight':''}>${escapeHTML(row)}</div>`).join('')}</div>
    </section>`;
    $('#developmentDetail').innerHTML=`
      <div class="development-map-header">
        <div><h2>${escapeHTML(current.title)}</h2><span class="development-map-meta">版式示意</span></div>
        <span class="development-map-status">${kindLabel[current.kind]}</span>
      </div>
      <div class="development-map-compare">${comparison('调整前',current.before)}${comparison('调整后',current.after)}</div>
      <section class="development-map-process">
        <h3>过程与验收</h3>
        <ol>${current.steps.map(([stage,note])=>`<li><strong>${escapeHTML(stage)}</strong>　${escapeHTML(note)}</li>`).join('')}</ol>
        ${current.page?`<button type="button" class="secondary-button" data-development-page="${escapeHTML(current.page)}">${escapeHTML(current.action)}</button>`:''}
      </section>`;
  }
  $('#developmentPage').addEventListener('click',event=>{
    const filter=event.target.closest('[data-development-filter]');
    if(filter){
      developmentFilter=filter.dataset.developmentFilter;
      $$('#developmentPage [data-development-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button===filter)));
      renderDevelopmentMap();
      return;
    }
    const entry=event.target.closest('[data-development-entry]');
    if(entry){
      selectedDevelopment=entry.dataset.developmentEntry;
      renderDevelopmentMap();
      $('#developmentEntries [aria-pressed="true"]')?.focus();
      return;
    }
    const module=event.target.closest('[data-development-page]');
    if(module){
      showModulePage(module.dataset.developmentPage);
      const heading=$('.module-page.active h1');
      heading.tabIndex=-1;
      heading.focus();
    }
  });
  $('#reviewScheduleForm').addEventListener('submit',saveReviewSchedule);
  $('#reviewPage').addEventListener('click',e=>{
    const scheduled=e.target.closest('[data-review-task],[data-review-pause]');
    if(scheduled){
      const task=executionTask(scheduled.dataset.reviewTask||scheduled.dataset.reviewPause);
      if(!task?.reviewOccurrence)return;
      if(scheduled.dataset.reviewPause){
        endQuickExecution(task,false);
        renderScheduledReviews();
      }else openScheduledReview(task,scheduled.hasAttribute('data-review-start'));
      return;
    }
    const tab=e.target.closest('[data-review-tab]');if(tab){reviewV17SetTab(tab.dataset.reviewTab);return;}
    const open=e.target.closest('[data-review-open]');if(open){const rec=reviewV17Records.find(x=>x.id===open.dataset.reviewOpen);if(rec){reviewV17Period=rec.period;reviewV17Anchor=new Date(rec.startDate+'T12:00:00');reviewV17DraftLoadedKey=null;reviewV17SetTab('cycle');reviewV17Draft=rec;const map={achievements:'reviewV17Achievements',deviations:'reviewV17Deviations',causes:'reviewV17Causes',insights:'reviewV17Insights',nextActions:'reviewV17NextActions'};Object.entries(map).forEach(([k,id])=>$('#'+id).value=rec[k]||'');}return;}
    const toggle=e.target.closest('[data-improvement-toggle]');if(toggle){const x=reviewV17Improvements.find(z=>z.id===toggle.dataset.improvementToggle);if(x)x.status=x.status==='done'?'open':'done';reviewV17Persist();renderReviewPage();return;}
    const del=e.target.closest('[data-improvement-delete]');if(del){reviewV17Improvements=reviewV17Improvements.filter(z=>z.id!==del.dataset.improvementDelete);reviewV17Persist();renderReviewPage();return;}
  });
  bindTabKeys($$('[data-review-tab]'));
  $('#reviewV17SaveDraft').addEventListener('click',()=>reviewV17Save(false));
  $('#reviewV17Complete').addEventListener('click',()=>reviewV17Save(true));
  $('#reviewV17AddImprovement').addEventListener('click',()=>{
    const title=prompt('改进事项名称：');if(!title||!title.trim())return;
    reviewV17Improvements.unshift({id:makeId('improve'),title:title.trim(),source:'手动创建',status:'open',createdAt:new Date().toISOString()});
    reviewV17Persist();renderReviewPage();showToast('改进项已创建。');
  });
  $('#saveAppPreferences').addEventListener('click',saveAppPreferences);
  $('#exportDemoData').textContent='导出完整备份';
  $('#exportDemoData').addEventListener('click',()=>{
    try{persistRingsState();reviewV17Persist();workspaceData.exportBackup();}
    catch(error){showToast('备份导出失败：'+error.message);}
  });
  $('#importWorkspaceBackup').addEventListener('click',()=>$('#workspaceBackupFile').click());
  $('#workspaceBackupFile').addEventListener('change',async event=>{
    const file=event.target.files[0];event.target.value='';
    if(!file)return;
    try{
      const backup=workspaceData.parseBackup(await file.text());
      const incoming=backup.data[RINGS_DATA_KEY];
      const range=backup.full?'导入将替换本机工作台和复盘记录。':'旧版备份只会替换本机核心工作台记录。';
      if(!confirm(`${range}\n备份包含 ${incoming.tasks.length} 项任务、${incoming.plans.length} 条排期、${incoming.candidates.length} 条候选事项。\n继续导入吗？`))return;
      const progress=document.createElement('dialog');
      progress.textContent='正在将备份写入本机数据库…';
      progress.addEventListener('cancel',event=>event.preventDefault());
      document.body.append(progress);progress.showModal();
      reloadingImportedWorkspace=true;
      try{await workspaceData.restoreBackup(backup);}
      catch(error){reloadingImportedWorkspace=false;throw error;}
      finally{progress.close();progress.remove();}
      location.reload();
    }catch(error){showToast('导入失败：'+error.message);}
  });
  $('#openWorkspaceTrash').addEventListener('click',openWorkspaceTrash);
  $('#downloadPreImport').hidden=ringsStorage.browserOnly;
  $('#downloadPreImport').addEventListener('click',async()=>{
    try{
      const backup=await ringsStorage.importBackup();
      if(!backup){showToast('尚无导入前副本。');return;}
      workspaceData.downloadBackup(backup,'RINGS-导入前副本.json');
    }catch(error){showToast(error.message);}
  });
  $('#resetDemoData').hidden=!ringsStorage.browserOnly;
  $('#resetDemoData').addEventListener('click',()=>{if(!ringsStorage.browserOnly)return;if(!confirm('清除本地数据并恢复原型内置演示数据，确定继续吗？'))return;safeStorageRemove(RINGS_DATA_KEY);safeStorageRemove('rings-review-note-v10');location.reload();});

  $('#settingsConfigArea').addEventListener('click',e=>{
    if(e.target.id==='settingsAddButton'){const id=$('#settingsAddItem').value;if(!id)return;collectSettingsConfig();const arr=navigationDraft[activeSettingsTab];const names={home:'调度首页',candidate:'候选事项',planning:'执行规划',review:'复盘',statistics:'统计',development:'开发地图',settings:'设置',trash:'回收站',capture:'快速捕捉',resource:'收藏资料',task:'新建任务',goal:'新建目标',habit:'新建习惯',event:'新建日历事件',focus:'全屏专注',help:'帮助'};const found=arr.find(x=>x.id===id);if(found)found.visible=true;else arr.push({id,label:names[id],visible:true,group:activeSettingsTab==='sidebar'?sidebarGroup({id}):undefined});renderSettingsConfig();return;}
    const b=e.target.closest('[data-move-setting]');if(!b)return;collectSettingsConfig();const arr=navigationDraft[activeSettingsTab],row=b.closest('.settings-row'),i=arr.findIndex(x=>x.id===row.dataset.settingId),j=i+Number(b.dataset.moveSetting);if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];renderSettingsConfig();});
  $('#saveNavSettings').addEventListener('click',()=>{collectSettingsConfig();navConfig=structuredClone(navigationDraft);safeStorageSet('rings-nav-config-v08',JSON.stringify(navConfig));persistRingsState();applySidebarConfig();applyTopConfig();showModulePage('settings');showToast('导航与快捷按钮配置已保存。');});
  $('#resetNavSettings').addEventListener('click',()=>{
    navConfig={sidebar:[
      {id:'home',label:'调度首页',visible:true,group:'工作区'},
      {id:'candidate',label:'候选事项',visible:true,group:'工作区'},
      {id:'planning',label:'执行规划',visible:true,group:'工作区'},
      {id:'review',label:'复盘',visible:true,group:'工作区'},
      {...defaultStatisticsNavigation},
      {...defaultDevelopmentNavigation},
      {id:'settings',label:'设置',visible:true,group:'回顾与管理'},
      {...defaultTrashNavigation}
    ],top:[
      {id:'capture',label:'快速捕捉',visible:true},
      {id:'resource',label:'收藏资料',visible:true},
      {id:'task',label:'新建任务',visible:true},
      {id:'goal',label:'新建目标',visible:true},
      {id:'habit',label:'新建习惯',visible:false},
      {id:'event',label:'新建日历事件',visible:false},
      {id:'focus',label:'全屏专注',visible:false},
      {id:'help',label:'帮助',visible:true}
    ]};
    navigationDraft=null;
    safeStorageRemove('rings-nav-config-v08');persistRingsState();renderSettingsConfig();applySidebarConfig();applyTopConfig();showModulePage('settings');showToast('已恢复默认导航与快捷按钮配置。');
  });
  // Keep custom top actions as an independent strip, preserving search and the existing topbar geometry.
  const topStrip=document.createElement('div');topStrip.id='customTopActions';topStrip.className='custom-top-actions';$('#topbarCustomAnchor')?.replaceWith(topStrip);
  $('.sidebar').addEventListener('click',e=>{const b=e.target.closest('.nav-item');if(!b)return;const id=b.dataset.page||({ '调度首页':'home','候选事项':'candidate','规划':'planning','复盘':'review','统计':'statistics','设置':'settings'}[b.dataset.nav]||'home');showModulePage(id);});

  function setScheduleFocus(enabled){
    const panel=$('.schedule-panel');
    const button=$('#focusSchedule');
    panel.classList.toggle('is-focus',enabled);
    document.body.classList.toggle('schedule-focus-mode',enabled);
    button.setAttribute('aria-pressed',String(enabled));
    button.title=enabled?'退出全屏专注':'全屏专注调度';
    button.querySelector('span').textContent=enabled?'退出专注':'全屏专注';
    HOUR_HEIGHT=enabled?64:48;
    renderAll();
  }
  $('#focusSchedule').addEventListener('click',()=>{
    setScheduleFocus(!$('.schedule-panel').classList.contains('is-focus'));
  });
  if($('#helpButton'))$('#helpButton').addEventListener('click',()=>showToast('交互提示：可拖动任务卡片到时间线上；也可以点击「安排到时间」。'));
  $('#globalSearch').addEventListener('input',e=>{$('#poolSearch').value=e.target.value;renderPool();});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||document.querySelector('dialog:modal'))return;
    const modalOpen=Boolean($('.modal-backdrop.open'));
    if(e.key==='Escape'){
      if(modalOpen)closeModals();
      else if($('.schedule-panel').classList.contains('is-focus'))setScheduleFocus(false);
      return;
    }
    if(modalOpen||$('#focusOverlay.open'))return;
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#globalSearch').focus();}
    if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))openCreate('candidate');
  });

  // ---------- RINGS v1.6: execution timeline, heartbeat and recovery ----------
  let v16LastHeartbeatPersist=0;
  let v16RecoveredTasks=[];
  const v16Now=()=>new Date().toISOString();
  const v16DateTime=iso=>{
    if(!iso)return '时间未记录';
    const d=new Date(iso);
    if(Number.isNaN(d.getTime()))return '时间未记录';
    return d.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  };
  const v16Duration=s=>{
    const n=Math.max(0,Math.round(Number(s)||0));
    if(n<60)return `${n} 秒`;
    const m=Math.round(n/60);
    if(m<60)return `${m} 分钟`;
    const h=Math.floor(m/60),r=m%60;
    return r?`${h} 小时 ${r} 分钟`:`${h} 小时`;
  };
  function v16SessionSeconds(session){
    if(session.timeAccuracy==='unknown')return 0;
    if(session.actualDurationMin!=null&&Number.isFinite(Number(session.actualDurationMin)))return Math.max(0,Number(session.actualDurationMin)*60);
    const end=session.endedAt||session.closedAt||session.lastHeartbeatAt||session.startedAt;
    return Math.max(0,(new Date(end)-new Date(session.startedAt))/1000);
  }
  function v16SessionKind(session){
    if(session.recoveryState==='interrupted')return '意外中断';
    if(session.closedAt&&!session.endedAt)return '中断 / 退出';
    if(session.endedAt)return '正常结束';
    return '进行中';
  }
  function v16RenderSessionTimeline(task){
    if(!task)return;
    const list=(task.executionSessions||[]).slice().sort((a,b)=>new Date(b.startedAt)-new Date(a.startedAt));
    const total=list.reduce((sum,x)=>sum+v16SessionSeconds(x),0);
    const completed=list.filter(x=>x.endedAt).length;
    const interrupted=list.filter(x=>x.recoveryState==='interrupted').length;
    const summary=document.getElementById('focusSessionSummary');
    const timeline=document.getElementById('focusSessionTimeline');
    if(!summary||!timeline)return;
    summary.innerHTML=`<div class="v16-session-chip">累计执行<strong>${v16Duration(total)}</strong></div><div class="v16-session-chip">执行段数<strong>${list.length}</strong></div><div class="v16-session-chip">异常中断<strong>${interrupted}</strong></div>`;
    timeline.innerHTML=list.length?list.map((x,i)=>{
      const active=!x.closedAt&&!x.endedAt;
      const accuracy=x.timeAccuracy==='unknown'?'未记录':x.timeAccuracy==='approximate'?'估算':'精确';
      const dateLine=`${v16DateTime(x.startedAt)}${x.endedAt||x.closedAt?' → '+v16DateTime(x.endedAt||x.closedAt):' → 现在'}`;
      const duration=x.timeAccuracy==='unknown'?'未记录':v16Duration(v16SessionSeconds(x));
      return `<div class="v16-session-row"><span class="v16-session-dot ${x.recoveryState==='interrupted'?'interrupted':''}"></span><div><strong>第 ${list.length-i} 段 · ${v16SessionKind(x)}</strong><small>${dateLine}<br>${accuracy}${x.recoveryState==='interrupted'?' · 已按最后心跳截断':''}</small></div><span class="v16-session-duration">${duration}</span></div>`;
    }).join(''):'<div class="context-copy">还没有执行记录。开始专注后会在这里形成时间线。</div>';
  }
  function v16RecoverOpenSessions(){
    const now=v16Now();
    tasks.forEach(task=>{
      ensureTaskExecutionModel(task);
      (task.executionSessions||[]).forEach(session=>{
        if(session.source==='quick_dispatch'||!session.startedAt||session.closedAt||session.endedAt)return;
        const hasReliableCheckpoint=!!session.lastHeartbeatAt;
        const checkpoint=session.lastHeartbeatAt||session.startedAt;
        if(!hasReliableCheckpoint){
          session.timeAccuracy='unknown';
          session.actualDurationMin=null;
        }
        const checkpointMs=new Date(checkpoint).getTime();
        const startMs=new Date(session.startedAt).getTime();
        if(!Number.isFinite(checkpointMs)||!Number.isFinite(startMs))return;
        // The open segment is cut at its last durable heartbeat; downtime is never counted.
        session.closedAt=new Date(Math.max(startMs,checkpointMs)).toISOString();
        session.recoveryState='interrupted';
        session.interruptionDetectedAt=now;
        session.actualDurationMin=session.timeAccuracy==='unknown'?null:Math.round((new Date(session.closedAt)-new Date(session.startedAt))/6000)/10;
        session.closedReason='browser_or_tab_interruption';
        task.status='in_progress';
        task.done=false;
        if(!v16RecoveredTasks.some(x=>x.taskId===task.id))v16RecoveredTasks.push({taskId:task.id,sessionId:session.id,checkpoint:session.closedAt});
      });
    });
    if(v16RecoveredTasks.length)persistRingsState();
  }
  function v16RenderRecoveryBanner(){
    const banner=document.getElementById('v16RecoveryBanner'),list=document.getElementById('v16RecoveryList');
    if(!banner||!list)return;
    const live=v16RecoveredTasks.filter(r=>tasks.some(t=>t.id===r.taskId&&!['completed','cancelled','abandoned'].includes(taskStatus(t))));
    v16RecoveredTasks=live;
    banner.hidden=!live.length;
    list.innerHTML=live.map(r=>{
      const task=tasks.find(t=>t.id===r.taskId);
      const session=task?.executionSessions?.find(x=>x.id===r.sessionId);
      return task?`<div class="v16-recovery-item"><div><strong>${escapeHTML(task.title)}</strong><small>中断点：${v16DateTime(r.checkpoint)} · 已记录 ${session?.actualDurationMin==null?'未记录':v16Duration(session.actualDurationMin*60)}</small></div><button type="button" data-v16-resume="${task.id}">检查并继续</button></div>`:'';
    }).join('');
  }
  const v16OriginalRenderFocusContext=renderFocusContext;
  renderFocusContext=function(){
    v16OriginalRenderFocusContext();
    v16RenderSessionTimeline(getFocusTask());
  };
  const v16OriginalUpdateFocusTimer=updateFocusTimer;
  updateFocusTimer=function(){
    v16OriginalUpdateFocusTimer();
    const task=getFocusTask(),session=task&&focusActiveSession(task);
    if(!session)return;
    const now=Date.now();
    session.lastHeartbeatAt=v16Now();
    if(now-v16LastHeartbeatPersist>=15000){
      v16LastHeartbeatPersist=now;
      persistRingsState();
      v16RenderSessionTimeline(task);
    }
  };
  const v16OriginalOpenFocus=openFocus;
  openFocus=function(taskId,planId=null){
    const before=tasks.find(t=>t.id===taskId);
    const oldSessions=before?.executionSessions?.length||0;
    v16OriginalOpenFocus(taskId,planId);
    const task=getFocusTask(),session=task&&focusActiveSession(task);
    if(session){
      session.lastHeartbeatAt=v16Now();
      session.recoveryState=null;
      v16LastHeartbeatPersist=Date.now();
      persistRingsState();
      v16RenderSessionTimeline(task);
      if(task.executionSessions.length>oldSessions)showToast('已开启新的执行 Session，历史记录保留。');
    }
    v16RecoveredTasks=v16RecoveredTasks.filter(x=>x.taskId!==taskId);
    v16RenderRecoveryBanner();
  };
  // The unload handler above writes the final heartbeat before persistence.
  document.addEventListener('click',e=>{
    const resume=e.target.closest('[data-v16-resume]');
    if(resume){
      const id=resume.dataset.v16Resume;
      const rec=v16RecoveredTasks.find(x=>x.taskId===id);
      const task=tasks.find(x=>x.id===id);
      if(task){
        if(rec){task.lastRecoveryCheckpoint=rec.checkpoint;task.recoveryAcknowledgedAt=v16Now();}
        openFocus(id);
        showToast('已从中断点恢复；新的执行时间将单独记录。');
      }
    }
  });
  // Add a visible cross-day / schedule-overrun note without moving later plans.
  function v16PlanImpact(task){
    const plan=latestTaskPlan(task);
    if(!plan)return null;
    const end=planEndDateTime(plan);
    if(!end)return null;
    const now=new Date();
    if(now<=end)return null;
    const following=plans.filter(p=>p.type==='task'&&p.id!==plan.id&&p.status!=='cancelled'&&p.date===plan.date&&new Date(`${p.date}T${minutesText(p.start)}:00`)>end&&!p.done);
    return {end,following};
  }
  const v16OriginalFinishFocusSession=finishFocusSession;
  finishFocusSession=function(finalStatus=null,reason=''){
    const task=getFocusTask();
    const impact=task&&finalStatus==='completed'?v16PlanImpact(task):null;
    if(task&&finalStatus==='completed'&&focusAccuracy==='unknown')task.actualEndAt=null;
    v16OriginalFinishFocusSession(finalStatus,reason);
    if(impact&&impact.following.length){
      const names=impact.following.slice(0,2).map(p=>p.title).join('、');
      showToast(`已完成。原计划之后还有 ${impact.following.length} 项可能受影响：${names}；未自动调整时间。`);
    }
  };
  window.addEventListener('beforeunload',()=>{
    const task=getFocusTask(),session=task&&focusActiveSession(task);
    if(session)session.lastHeartbeatAt=v16Now();
    persistRingsState();
  });
  function refreshWorkspaceAfterChange(){
    persistRingsState();
    renderAll();
    renderExecutionPage();
    renderCandidatePage();
    renderPlanningPage();
    renderReviewPage();
  }

  function canDeleteTask(task){
    if(!activeExecutionSession(task)&&!hasActiveSubtasks(task))return true;
    showToast('请先结束正在执行的任务或子任务。');
    return false;
  }
  function moveWorkspaceToTrash(type,id){
    const task=type==='task'?executionTask(id):null;
    if(type==='task'&&(!task||!canDeleteTask(task)))return false;
    const parent=parentOfSubtask(task);
    const list=parent?taskSubtasks(parent):{task:tasks,habit:habits,candidate:candidates,goal:goals,event:plans}[type];
    const index=list?.findIndex(item=>item.id===id);
    if(index===undefined||index<0)return false;
    const [record]=list.splice(index,1);
    const linkedTaskIds=type==='task'?new Set([id,...taskSubtasks(record).map(task=>task.id)]):new Set();
    const linkedPlans=type==='task'?plans.filter(plan=>linkedTaskIds.has(plan.taskId))
      :type==='habit'?plans.filter(plan=>plan.habitId===id):[];
    const links=type==='goal'?tasks.filter(t=>t.goalId===id||t.goal===record.title).map(t=>({
      id:t.id,goal:t.goal,stageId:t.stageId
    })):[];
    const related=new Set(linkedPlans.map(p=>p.id));
    if(related.size)plans=plans.filter(p=>!related.has(p.id));
    for(const link of links){
      const task=tasks.find(t=>t.id===link.id);
      task.goalId=null;task.stageId=null;task.goal=task.collection||'未分类';
    }
    const goalContext=type==='goal'?ganttContext[id]:undefined;
    if(type==='goal')delete ganttContext[id];
    const placement=parent?{parentTaskId:parent.id,index}:{};
    recycleBin.unshift({id:makeId('trash'),type:parent?'subtask':type,record,linkedPlans,links,goalContext,
      ...placement,deletedAt:new Date().toISOString()});
    return true;
  }

  function restoreWorkspaceRecord(entry){
    const child=entry.type==='subtask';
    const parent=child?tasks.find(task=>task.id===entry.parentTaskId):null;
    if(child&&!parent)return showToast('原父任务不存在，请先恢复父任务。');
    const list=child?taskSubtasks(parent):{task:tasks,habit:habits,candidate:candidates,goal:goals,event:plans}[entry.type];
    const restoredIds=new Set([entry.record.id,...(entry.type==='task'?taskSubtasks(entry.record).map(task=>task.id):[])]);
    const conflict=child||entry.type==='task'
      ?allExecutionTasks().some(task=>restoredIds.has(task.id))
      :list?.some(record=>record.id===entry.record.id);
    if(!list||conflict)return showToast('现有记录标识冲突，回收项已保留。');
    if((entry.linkedPlans||[]).some(plan=>plans.some(current=>current.id===plan.id))){
      return showToast('现有排期标识冲突，回收项已保留。');
    }
    const record=entry.record;
    if(entry.type==='task'&&record.goalId&&!goals.some(goal=>goal.id===record.goalId)){
      const deletedGoal=recycleBin.find(item=>item.type==='goal'&&item.record.id===record.goalId);
      if(deletedGoal&&!deletedGoal.links.some(link=>link.id===record.id)){
        deletedGoal.links.push({id:record.id,goal:record.goal,stageId:record.stageId});
      }
      record.goalId=null;record.stageId=null;record.goal=record.collection||'未分类';
    }
    if(child)list.splice(Number.isInteger(entry.index)?entry.index:list.length,0,record);
    else list.unshift(record);
    if(entry.type==='goal'&&entry.goalContext)ganttContext[record.id]=entry.goalContext;
    plans.push(...(entry.linkedPlans||[]));
    for(const link of entry.links||[]){
      const task=tasks.find(t=>t.id===link.id);
      if(task&&!task.goalId){task.goalId=record.id;task.goal=link.goal||record.title;task.stageId=link.stageId||null;}
    }
    recycleBin=recycleBin.filter(item=>item.id!==entry.id);
    refreshWorkspaceAfterChange();
    renderWorkspaceTrash();
    $('#trashHeading').focus();
    showToast('记录已恢复。');
  }

  const trashTypes={task:'任务',subtask:'子任务',habit:'习惯',candidate:'候选事项',goal:'目标',event:'日历事件'};
  let trashType='all';
  $('#trashTypes').innerHTML=[['all','全部'],...Object.entries(trashTypes)].map(([key,label])=>
    `<button type="button" class="choice-button" data-trash-type="${key}" aria-pressed="${key==='all'}">${label}</button>`).join('');
  $('#trashTypes').addEventListener('click',event=>{
    const button=event.target.closest('[data-trash-type]');
    if(!button)return;
    trashType=button.dataset.trashType;
    renderWorkspaceTrash();
  });
  $('#trashSearch').addEventListener('input',renderWorkspaceTrash);

  function openWorkspaceTrash(){
    showModulePage('trash');
    $('#trashHeading').focus();
  }

  function renderWorkspaceTrash(){
    const query=$('#trashSearch').value.trim().toLowerCase();
    const rows=recycleBin.filter(entry=>(trashType==='all'||entry.type===trashType)&&
      (entry.record.title||'未命名').toLowerCase().includes(query));
    $$('#trashTypes [data-trash-type]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.trashType===trashType)));
    $('#trashCount').textContent=`显示 ${rows.length} / ${recycleBin.length} 项`;
    $('#trashRows').innerHTML=rows.map(entry=>{
      const title=entry.record.title||'未命名';
      return `<article class="trash-row">
        <div><div class="trash-entry-title">${escapeHTML(title)}</div>
        <span class="trash-entry-date">${trashTypes[entry.type]} · 删除于 ${escapeHTML(new Date(entry.deletedAt).toLocaleString('zh-CN'))}</span></div>
        <div class="trash-actions">
          <button type="button" class="secondary-button" data-restore-trash="${escapeHTML(entry.id)}">恢复</button>
          <button type="button" class="text-action trash-purge" data-purge-trash="${escapeHTML(entry.id)}">永久删除</button>
        </div>
      </article>`;
    }).join('')||`<div class="empty-pool">${recycleBin.length?'没有符合筛选条件的记录。':'回收站为空。'}</div>`;
  }

  $('#trashRows').addEventListener('click',event=>{
    const button=event.target.closest('[data-restore-trash],[data-purge-trash]');
    if(!button)return;
    const entry=recycleBin.find(item=>item.id===(button.dataset.restoreTrash||button.dataset.purgeTrash));
    if(!entry)return;
    if(button.dataset.restoreTrash){restoreWorkspaceRecord(entry);return;}
    if(!confirm(`永久删除「${entry.record.title||'未命名'}」及其回收快照中的数据？此操作无法撤销。`))return;
    recycleBin=recycleBin.filter(item=>item.id!==entry.id);
    persistRingsState();
    renderWorkspaceTrash();
    $('#trashHeading').focus();
    showToast('记录已永久删除。');
  });

  function convertWorkspaceCandidate(type,id=$('#candidateDetailId').value){
    const candidate=candidates.find(c=>c.id===id);
    if(!candidate)return;
    if(candidate.convertedTarget||candidate.status==='已转化')return showToast('该候选事项已经转化。');
    const names={task:'任务',goal:'目标',event:'日历事件'};
    const source={id:makeId(type),title:candidate.title,sourceCandidateId:candidate.id,materials:type==='task'?[]:(candidate.materials||[]).filter(item=>!item.checklistItemId&&item.role!=='target').map(({data,...metadata})=>metadata)};
    const finish=()=>{
      candidate.status='已转化';
      candidate.convertedTarget={type,id:source.id};
      refreshWorkspaceAfterChange();
      closeModals();
      if(type==='task')showExecutionTask(source);
      if(type==='goal'){selectedGoalId=source.id;showModulePage('planning');}
      if(type==='event'){selectedDate=fromISO(plans.find(p=>p.id===source.id).date);currentView='day';showModulePage('home');renderAll();}
      showToast('已转为'+names[type]+'，来源已保留。');
    };
    if(type==='event'){
      let dialog=$('#candidateEventDialog');
      if(!dialog){
        dialog=document.createElement('dialog');
        dialog.id='candidateEventDialog';
        dialog.setAttribute('aria-label','转为日历事件');
        dialog.style.cssText='width:min(440px,92vw);border:1px solid #d6e2da;border-radius:12px;padding:20px';
        document.body.append(dialog);
      }
      dialog.innerHTML='<form><h2>转为日历事件</h2><div class="field"><label>事件日期<input name="date" type="date" required></label></div><div class="field"><label>开始时间<input name="time" type="time" value="09:00" required></label></div><button class="secondary-button" type="button">取消</button><button class="primary-button" type="submit">确认转换</button></form>';
      dialog.querySelector('[name=date]').value=toISO(selectedDate);
      dialog.querySelector('button[type=button]').onclick=()=>dialog.close();
      dialog.querySelector('form').onsubmit=event=>{
        event.preventDefault();
        const form=new FormData(event.currentTarget);
        const [hour,minute]=form.get('time').split(':').map(Number);
        plans.push({...source,date:form.get('date'),start:hour*60+minute,duration:30,type:'event',endPending:true,note:candidate.context,meta:'结束时间待补'});
        dialog.close();
        finish();
      };
      dialog.showModal();
      return;
    }
    if(!confirm(`将「${candidate.title}」转为${names[type]}并保留候选事项？`))return;
    if(type==='task')tasks.unshift({...source,estimate:45,priority:'medium',goal:'未分类',collection:'未分类',deadline:'无期限',note:candidate.context,subtasks:workspaceData.normalizeCandidateParts(candidate).checklist.filter(row=>!row.autoTitle&&!row.legacyMaterials).map(row=>row.title),kind:'standard',done:false});
    if(type==='goal')goals.unshift({...source,context:candidate.context,stages:[],createdAt:new Date().toISOString(),status:'进行中'});
    finish();
  }

  const goalToGanttStatus={'已完成':'completed','已暂停':'on_hold','已归档':'archived','进行中':'active','草稿':'draft'};
  const ganttToGoalStatus={completed:'已完成',on_hold:'已暂停',archived:'已归档',active:'进行中',draft:'草稿'};
  const dayOnly=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}/.test(value)?value.slice(0,10):'';
  function ganttTaskActualStart(task){
    const first=(task.executionSessions||[])
      .filter(session=>session.timeAccuracy!=='unknown'&&Number.isFinite(Date.parse(session.startedAt)))
      .reduce((earliest,session)=>!earliest||Date.parse(session.startedAt)<Date.parse(earliest.startedAt)?session:earliest,null);
    if(!first)return null;
    const date=new Date(first.startedAt);
    return {date:toISO(date),time:minutesText(date.getHours()*60+date.getMinutes()),
      approximate:['approx','approximate'].includes(first.timeAccuracy)};
  }
  function projectGantt(){
    const goalIds=new Set(goals.map(goal=>goal.id));
    const executionTasks=allExecutionTasks();
    const taskIds=new Set(executionTasks.map(task=>task.id));
    const stages=goals.flatMap(goal=>goal.stages.map((stage,index)=>({...stage,status:stageDisplayState(goal,stage),goalId:goal.id,order:index+1})));
    return {
      directions,directionsInitialized:true,trash:[],
      goals:goals.map(goal=>({...goal,...ganttContext[goal.id],id:goal.id,title:goal.title,description:goal.context||'',
        directionId:goalDirectionId(goal)||null,startDate:dayOnly(goalPlanningField(goal,'startDate')),
        dueDate:dayOnly(goal.dueDate),status:planningGoalStatus(goal),goalType:goalTypeOf(goal),metricType:'milestone'})),
      stages,
      tasks:executionTasks.map(task=>({...task,title:executionTitle(task),description:task.note||'',actualStart:ganttTaskActualStart(task),goalId:goalIds.has(taskGoalId(task))?taskGoalId(task):null,
        stageId:stages.some(stage=>stage.id===(parentOfSubtask(task)||task).stageId&&stage.goalId===taskGoalId(task))?(parentOfSubtask(task)||task).stageId:null,deadline:dayOnly(task.deadlineAt||task.deadline),status:taskStatus(task),
        schedule:taskIsScheduled(task)?'planned':'unscheduled'})),
      candidates:candidates.map(candidate=>({...candidate,description:candidate.context||'',converted:!!candidate.convertedTarget||candidate.status==='已转化'})),
      plans:plans.filter(plan=>plan.type==='task'&&taskIds.has(plan.taskId)).map(plan=>({
        id:plan.id,taskId:plan.taskId,startAt:plan.date,endAt:plan.ganttEndDate||plan.date,status:plan.status==='cancelled'?'cancelled':plan.done?'completed':'planned'
      })),
    };
  }

  function saveGanttChange(kind,item){
    if(kind==='goal'||kind==='stage'){
      const goal=goals.find(entry=>entry.id===(kind==='goal'?item.id:item.goalId));
      const record=kind==='goal'?goal:goal?.stages.find(entry=>entry.id===item.id);
      const start=dayOnly(item.startDate),end=dayOnly(item.dueDate);
      if(!record||(start&&end&&start>end))return false;
      if(kind==='goal')ganttContext[goal.id]={...ganttContext[goal.id],startDate:start};
      else record.startDate=start;
      record.dueDate=end;
    }else if(kind==='plan'){
      const plan=plans.find(entry=>entry.id===item.id&&entry.taskId===item.taskId&&entry.type==='task');
      const start=dayOnly(item.startAt),end=dayOnly(item.endAt);
      if(!plan||!start||!end||start>end)return false;
      if(start!==plan.date&&hasScheduleCollision(start,plan.start,plan.duration,plan.id)
        &&!confirm('这个时间段已有安排。仍然保留重叠排期吗？'))return false;
      plan.date=start;
      if(start===end)delete plan.ganttEndDate;
      else plan.ganttEndDate=end;
    }else if(kind==='deadline'){
      const task=executionTask(item.id);
      if(!task)return false;
      const date=dayOnly(item.deadline);
      task.deadlineAt=date||null;
      task.deadline=date?`${Number(date.slice(5,7))}月${Number(date.slice(8,10))}日`:'未设置';
    }else return false;
    refreshWorkspaceAfterChange();
    return true;
  }
  window.ringsGanttBridge={
    read:()=>structuredClone(projectGantt()),
    getDirection:()=>planningDirection,
    getGoal:()=>selectedGoalId,
    selectDirection:selectPlanningDirection,
    selectGoal:id=>{if(goals.some(goal=>goal.id===id)){selectedGoalId=id;viewedStageId=null;}},
    saveChange:saveGanttChange,
    openSchedule:(id,planId,date)=>{
      const task=executionTask(id);
      if(!task)return;
      if(planId||date)openPlanModal(id,{fromPlanning:true,date},planId);
      else openTaskOnSchedule(task);
    },
    openStageEditor,
    openRecordEditor:(type,id)=>{
      const edit={goal:openGoalEditor,task:openTaskEditModal}[type];
      const subtask=type==='task'?executionTask(id):null;
      if(subtask?.parentTaskId)showExecutionTask(subtask);
      else edit?.(id);
    }
  };

  let quickSelectedId=null,quickPendingId=null;
  function quickRunningTasks(){
    return allExecutionTasks().filter(task=>activeExecutionSession(task));
  }
  function renderQuickRunning(){
    const panel=$('#quickRunningPanel'),running=quickRunningTasks();
    const task=running.find(item=>item.id===quickSelectedId)||running[0];
    panel.hidden=!task;
    if(!task){panel.replaceChildren();return;}
    quickSelectedId=task.id;
    const session=activeExecutionSession(task);
    const stamp=new Date(session.startedAt);
    panel.innerHTML=`<strong>${escapeHTML(executionTitle(task))}</strong>
      <small>${minutesText(stamp.getHours()*60+stamp.getMinutes())} 开始 · 执行中</small>
      <div class="quick-running-controls"><button type="button" class="primary-button" data-quick-finish="${escapeHTML(task.id)}">完成并结束</button>
      <button type="button" class="secondary-button" data-quick-pause="${escapeHTML(task.id)}">中断</button></div>
      ${running.length>1?`<div class="quick-other-running">${running.filter(item=>item.id!==task.id).map(item=>`<button type="button" class="choice-button" data-quick-show="${escapeHTML(item.id)}">${escapeHTML(executionTitle(item))}</button>`).join('')}</div>`:''}`;
  }
  function showQuickSchedule(task){
    quickSelectedId=task.id;
    selectedDate=new Date();
    currentView='day';
    showModulePage('home');
    renderAll();
    focusDayTime();
  }
  function requestQuickStart(id){
    const task=executionTask(id);
    if(!task||!isPinnableTask(task))return;
    if(task.reviewOccurrence){openScheduledReview(task,true);return;}
    const parent=parentOfSubtask(task);
    if(parent&&!['not_started','in_progress','blocked'].includes(taskStatus(parent))){showToast('请先重新激活父任务。');return;}
    if(activeExecutionSession(task)){showQuickSchedule(task);return;}
    const running=quickRunningTasks();
    if(!running.length){beginQuickExecution(task,false);return;}
    quickPendingId=id;
    $('#quickDispatchMessage').textContent=`「${running.map(executionTitle).join('、')}」正在执行。选择「${executionTitle(task)}」的开始方式。`;
    const action=taskDisplayState(task)==='interrupted'?'继续':'开始';
    $('#quickDispatchParallel').textContent='并行'+action;
    $('#quickDispatchSwitch').textContent=running.length>1?'中断其他任务并'+action:'中断当前并'+action;
    dialogs.open($('#quickDispatchBackdrop'));
    $('#quickDispatchParallel').focus();
  }
  function beginQuickExecution(task,parallel){
    const resuming=taskDisplayState(task)==='interrupted';
    const now=new Date().toISOString();
    if(!parallel){
      for(const running of quickRunningTasks())closeExecutionSegment(activeExecutionSession(running),now);
    }
    closeModals();
    quickPendingId=null;
    ensureTaskExecutionModel(task);
    task.executionSessions.push({id:makeId('s'),source:'quick_dispatch',parallel,planId:null,
      startedAt:now,endedAt:null,closedAt:null,timeAccuracy:'exact'});
    task.actualStartAt=task.actualStartAt||now;
    task.actualEndAt=null;
    setTaskStatus(task,'in_progress');
    const parent=parentOfSubtask(task);
    if(parent&&taskStatus(parent)==='not_started')setTaskStatus(parent,'in_progress');
    v16RecoveredTasks=v16RecoveredTasks.filter(entry=>entry.taskId!==task.id);
    showQuickSchedule(task);
    showToast(resuming?'已继续执行，开始记录新片段。':parallel?'已并行开始，已记录开始时间。':'已记录实际开始时间。');
  }
  function endQuickExecution(task,finished){
    const session=activeExecutionSession(task);
    if(!session)return;
    if(finished&&task.reviewOccurrence){openScheduledReview(task);return;}
    if(finished&&hasActiveSubtasks(task)){showToast('请先结束正在执行的子任务。');return;}
    const now=new Date().toISOString();
    closeExecutionSegment(session,now,finished);
    if(finished){
      task.actualEndAt=now;
      setTaskStatus(task,'completed');
    }
    renderAll();
    if(['execution','task-management'].includes(activeModulePage))renderExecutionPage();
    showToast(finished?'任务已完成，实际结束时间已记录。':'已中断，当前片段已保存。稍后可继续。');
  }
  $('#quickDispatchParallel').addEventListener('click',()=>{
    const task=executionTask(quickPendingId);
    if(task&&!activeExecutionSession(task))beginQuickExecution(task,true);
  });
  $('#quickDispatchSwitch').addEventListener('click',()=>{
    const task=executionTask(quickPendingId);
    if(task&&!activeExecutionSession(task))beginQuickExecution(task,false);
  });
  document.addEventListener('click',event=>{
    const pin=event.target.closest('[data-pin-execution-task]');
    if(pin){
      const task=executionTask(pin.dataset.pinExecutionTask);
      if(task)setTaskPinned(task,task.sidebarPinned!==true);
      return;
    }
    const action=event.target.closest('[data-quick-start],[data-quick-finish],[data-quick-pause],[data-quick-show]');
    if(!action)return;
    if(action.dataset.quickStart){requestQuickStart(action.dataset.quickStart);return;}
    const task=executionTask(action.dataset.quickShow||action.dataset.quickFinish||action.dataset.quickPause);
    if(!task)return;
    if(action.dataset.quickShow){
      if(task.reviewOccurrence){openScheduledReview(task);return;}
      if(activeExecutionSession(task)){
        quickSelectedId=task.id;
        renderQuickRunning();
        $('[data-quick-finish]',$('#quickRunningPanel'))?.focus();
      }else{
        showExecutionTask(task);
      }
      return;
    }
    endQuickExecution(task,Boolean(action.dataset.quickFinish));
  });
  loadRingsState();
  setGoalOrderMode($(`#planningSort [data-sort="${CSS.escape(String(workspaceOrder.goalMode||'priority'))}"]`)?.dataset.sort||'priority');
  setStageOrderMode(workspaceOrder.stageMode==='manual'?'manual':'priority');
  setTaskOrderMode(workspaceOrder.taskMode==='manual'?'manual':'priority');
  syncTagCatalog();
  tasks.forEach(taskSubtasks);
  for(const goal of goals)goal.stages=normalizeGoalStages(goal);
  const sidebar=navConfig.sidebar;
  const oldExecutionIndex=sidebar.findIndex(item=>item.id==='execution');
  const planningNav=sidebar.find(item=>item.id==='planning');
  if(oldExecutionIndex!==-1){
    const oldExecution=sidebar[oldExecutionIndex];
    if(planningNav){
      planningNav.visible=planningNav.visible||oldExecution.visible;
      sidebar.splice(oldExecutionIndex,1);
    }else Object.assign(oldExecution,{id:'planning',label:'执行规划'});
  }
  if(planningNav?.label==='规划')planningNav.label='执行规划';
  const reviewIndex=sidebar.findIndex(item=>item.id==='review');
  if(reviewIndex!==-1&&sidebar[reviewIndex].group!=='工作区'){
    const [review]=sidebar.splice(reviewIndex,1);
    review.group='工作区';
    const executionIndex=sidebar.findIndex(item=>item.id==='planning'&&sidebarGroup(item)==='工作区');
    const lastWorkIndex=sidebar.findLastIndex(item=>sidebarGroup(item)==='工作区');
    sidebar.splice((executionIndex===-1?lastWorkIndex:executionIndex)+1,0,review);
  }
  const reviewPosition=sidebar.findIndex(item=>item.id==='review');
  if(reviewPosition!==-1&&sidebar[reviewPosition].label==='复盘与统计')sidebar[reviewPosition].label='复盘';
  if(!sidebar.some(item=>item.id==='statistics')){
    const workEnd=sidebar.findLastIndex(item=>sidebarGroup(item)==='工作区');
    sidebar.splice((reviewPosition===-1?workEnd:reviewPosition)+1,0,{...defaultStatisticsNavigation});
  }
  if(!sidebar.some(item=>item.id==='development')){
    const managementIndex=sidebar.findIndex(item=>sidebarGroup(item)==='回顾与管理');
    sidebar.splice(managementIndex===-1?sidebar.length:managementIndex,0,{...defaultDevelopmentNavigation});
  }
  if(!navConfig.sidebar.some(item=>item.id==='trash'))navConfig.sidebar.push({...defaultTrashNavigation});
  applyTopConfig();
  applySidebarConfig();
  loadAppPreferences();
  ringsEventLoad();
  v16RecoverOpenSessions();
  // Establish baseline after legacy normalization/recovery so migration itself is not logged as user activity.
  ringsEventBaseline=ringsSnapshot();
  if(dataHydrated)persistRingsState();
  renderAll();
  renderSettingsConfig();
  reviewV17Load();
  renderReviewScheduleSettings();
  tickReviewSchedule();
  renderReviewPage();
  if(initialPage)showModulePage(initialPage);
  setInterval(()=>{
    tickReviewSchedule();
    updateReviewCountdown();
  },1000);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)tickReviewSchedule();
  });
  setInterval(updateWorkspaceSummary,60_000);
  setInterval(()=>{if(currentView==='day')updateDayNow();},10_000);
}
