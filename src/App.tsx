import { useMemo, useState } from "react";
import CoursesPage from "./features/courses/CoursesPage";
import {
  Activity, Archive, ArrowRight, Bell, BookOpen, Check, ChevronDown, ChevronRight,
  CircleHelp, Clock3, FileText, FolderOpen, GraduationCap, HardDrive, Home,
  Moon, MoreHorizontal, Plus, Search, Settings, Share2, Sun, Users, Video,
  WandSparkles, Upload, ChartNoAxesCombined, Command
} from "lucide-react";

type Page = "home" | "courses" | "handouts" | "publishing" | "students" | "resources" | "settings";
const nav: { id: Page; label: string; icon: typeof Home; group: string }[] = [
  { id: "home", label: "工作台", icon: Home, group: "工作空间" },
  { id: "courses", label: "录播课程", icon: Video, group: "教学内容" },
  { id: "handouts", label: "题库与讲义", icon: BookOpen, group: "教学内容" },
  { id: "publishing", label: "内容发布", icon: Share2, group: "内容运营" },
  { id: "students", label: "学生档案", icon: Users, group: "教学管理" },
  { id: "resources", label: "资源管理", icon: FolderOpen, group: "系统" },
  { id: "settings", label: "设置", icon: Settings, group: "系统" }
];
const recent = [
  { icon: Video, color: "blue", title: "八上《大培优》· 第26讲", detail: "整式的乘法 · 昨天" },
  { icon: FileText, color: "green", title: "相似三角形专题讲义", detail: "教师版 v1.2 · 2天前" },
  { icon: Share2, color: "orange", title: "垂线段最短（二）", detail: "四平台素材 · 3天前" }
];
const tasks = ["整理第27讲视频与课时目录", "检查相似三角形讲义的公式排版", "准备本周四平台发布素材"];

function App() {
  const [page, setPage] = useState<Page>("home");
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const active = nav.find(n => n.id === page)!;
  const groups = useMemo(() => [...new Set(nav.map(n => n.group))], []);
  const title = active.label;

  return <div className={dark ? "app dark" : "app"}>
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">π</div>
        <div><strong>樊老师数学笔记</strong><span>教学与内容运营工作台</span></div>
      </div>
      <div className="nav-list">
        {groups.map(group => <div className="nav-group" key={group}>
          <div className="nav-caption">{group}</div>
          {nav.filter(n => n.group === group).map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={page === item.id ? "nav-item active" : "nav-item"} onClick={() => setPage(item.id)}>
              <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>
            </button>;
          })}
        </div>)}
      </div>
      <div className="sidebar-bottom">
        <div className="storage-status"><span className="status-dot"/> 本地工作区正常</div>
        <button className="nav-item" onClick={() => setPage("settings")}><Settings size={17}/>设置</button>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="breadcrumbs"><span>工作空间</span><ChevronRight size={14}/><strong>{title}</strong></div>
        <div className="top-actions">
          <label className="search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索课程、讲义、题目…" /><kbd>⌘ K</kbd></label>
          <button className="icon-button" aria-label="通知"><Bell size={18}/><i/></button>
          <button className="plain" onClick={() => setDark(!dark)} aria-label="切换主题">{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
          <button className="avatar">樊</button>
        </div>
      </header>

      {page === "home" ? <Dashboard setPage={setPage} done={done} setDone={setDone}/> : page === "courses" ? <CoursesPage/> : <ModulePage page={page} query={query} setPage={setPage}/>}
      <footer className="statusbar"><span><i className="status-dot"/> 工作区就绪</span><span>本地数据 · 尚未连接外部存储</span><span>V0.1.0 · 框架预览</span></footer>
    </main>
  </div>;
}

function Dashboard({ setPage, done, setDone }: { setPage: (p: Page) => void; done: string[]; setDone: (v: string[]) => void }) {
  return <section className="content">
    <div className="welcome-row"><div><div className="eyebrow">TEACHING WORKSPACE</div><h1>早上好，樊老师 <span>✦</span></h1><p>今天继续整理课程、讲义和发布内容。</p></div><button className="primary-button" onClick={() => setPage("courses")}><Plus size={16}/> 新建课程</button></div>
    <div className="quick-grid">
      <Quick icon={Video} tint="blue" title="录播课程" desc="管理课程与视频" onClick={() => setPage("courses")}/>
      <Quick icon={BookOpen} tint="green" title="题库与讲义" desc="整理题目和讲义" onClick={() => setPage("handouts")}/>
      <Quick icon={Share2} tint="orange" title="内容发布" desc="素材与四平台文案" onClick={() => setPage("publishing")}/>
      <Quick icon={Users} tint="purple" title="学生档案" desc="学生资料与学情" onClick={() => setPage("students")}/>
    </div>
    <div className="dashboard-grid">
      <section className="panel recent-panel">
        <div className="panel-heading"><div><h2>最近使用</h2><p>继续上次的工作</p></div><button className="text-button">查看全部 <ArrowRight size={14}/></button></div>
        <div className="recent-list">{recent.map((item, i) => {const Icon = item.icon; return <button className="recent-row" key={item.title} onClick={() => setPage(i === 0 ? "courses" : i === 1 ? "handouts" : "publishing")}><span className={"recent-icon "+item.color}><Icon size={17}/></span><span className="recent-copy"><b>{item.title}</b><small>{item.detail}</small></span><ChevronRight size={16} className="muted"/></button>})}</div>
      </section>
      <section className="panel tasks-panel">
        <div className="panel-heading"><div><h2>待办与提醒</h2><p>轻量记录，不增加复杂流程</p></div><MoreHorizontal size={19} className="muted"/></div>
        <div className="task-list">{tasks.map(task => <label className={done.includes(task) ? "task done" : "task"} key={task}><input type="checkbox" checked={done.includes(task)} onChange={e => setDone(e.target.checked ? [...done, task] : done.filter(x => x !== task))}/><span>{task}</span></label>)}</div>
      </section>
    </div>
    <div className="section-heading"><div><h2>工作模块</h2><p>围绕课程、讲义、发布和学生资料展开</p></div></div>
    <div className="module-grid">
      <ModuleCard icon={Video} tint="blue" title="录播课程管理" desc="课程 · 章节 · 课时 · 视频" count="从课程目录开始" onClick={() => setPage("courses")}/>
      <ModuleCard icon={BookOpen} tint="green" title="题库与讲义" desc="题目 · A4 编辑 · Word / PDF" count="进入讲义工作区" onClick={() => setPage("handouts")}/>
      <ModuleCard icon={Share2} tint="orange" title="四平台内容发布" desc="素材 · 封面 · 文案 · 数据" count="管理发布素材" onClick={() => setPage("publishing")}/>
      <ModuleCard icon={Users} tint="purple" title="学生档案管理" desc="学生资料 · 成绩 · 学情" count="查看学生档案" onClick={() => setPage("students")}/>
    </div>
    <div className="bottom-note"><WandSparkles size={16}/><span>工作台保持轻量：只呈现最近工作和需要处理的事项。</span><button onClick={() => setPage("resources")}>管理资源位置 <ArrowRight size={14}/></button></div>
  </section>;
}

function Quick({ icon: Icon, tint, title, desc, onClick }: { icon: typeof Video; tint: string; title: string; desc: string; onClick: () => void }) {
  return <button className="quick-card" onClick={onClick}><span className={"quick-icon "+tint}><Icon size={20}/></span><span><b>{title}</b><small>{desc}</small></span><ChevronRight size={16} className="quick-arrow"/></button>;
}
function ModuleCard({ icon: Icon, tint, title, desc, count, onClick }: { icon: typeof Video; tint: string; title: string; desc: string; count: string; onClick: () => void }) {
  return <button className="module-card" onClick={onClick}><div className="module-card-top"><span className={"quick-icon "+tint}><Icon size={20}/></span><ArrowRight size={16}/></div><b>{title}</b><small>{desc}</small><span className="module-foot">{count}</span></button>;
}

function ModulePage({ page, query, setPage }: { page: Page; query: string; setPage: (p: Page) => void }) {
  const config: Record<Page, { title: string; subtitle: string; icon: typeof Video; action: string; tabs: string[]; rows: string[][] }> = {
    home: {title:"工作台",subtitle:"最近工作和待办事项",icon:Home,action:"",tabs:[],rows:[]},
    courses: {title:"录播课程",subtitle:"管理课程目录、章节课时、原始视频和教辅资料。",icon:Video,action:"新建课程",tabs:["全部课程","七年级","八年级","九年级","专题课程"],rows:[["八上《大培优》","八年级 · 上册","36 讲","课程已建立"],["七上数学系统课","七年级 · 上册","24 讲","待整理目录"],["九年级中考专题","九年级","12 讲","制作中"]]},
    handouts: {title:"题库与讲义",subtitle:"维护题目资源，制作 A4 讲义并保留历史版本。",icon:BookOpen,action:"新建讲义",tabs:["最近编辑","讲义库","题库","版本记录"],rows:[["相似三角形专题讲义","八年级 · 几何","教师版 v1.2","编辑中"],["整式的乘法","八年级 · 代数","学生版 v1.0","已保存"],["垂线段最短（二）","八年级 · 几何","题目 6 道","待排版"]]},
    publishing: {title:"内容发布",subtitle:"统一管理素材、四个平台文案、封面和发布记录。",icon:Share2,action:"新增素材",tabs:["全部素材","待制作","待发布","已发布","数据复盘"],rows:[["垂线段最短（二）","课程片段 · 03:16","抖音 / 小红书 / B站 / 视频号","待发布"],["相似三角形的判定","独立录制 · 04:28","抖音 / B站","制作中"],["手拉手模型·导角","图文素材 · 6 张","小红书 / 视频号","已发布"]]},
    students: {title:"学生档案",subtitle:"集中记录学生资料、阶段成绩和知识点掌握情况。",icon:Users,action:"新增学生",tabs:["全部学生","七年级","八年级","九年级"],rows:[["陈同学","八年级 · XX中学","最近考试 101 / 120","持续跟踪"],["李同学","七年级 · XX中学","最近考试 92 / 120","已建立"],["王同学","九年级 · XX中学","最近考试 108 / 120","持续跟踪"]]},
    resources: {title:"资源管理",subtitle:"查看本地、NAS 和外接硬盘中的教学文件位置。",icon:FolderOpen,action:"添加存储位置",tabs:["全部位置","本地磁盘","NAS","外接硬盘"],rows:[["课程视频","本地磁盘","/Volumes/教学资料/课程","可用"],["讲义资料","NAS","smb://教学NAS/讲义","未连接"],["封面模板","本地磁盘","~/Documents/封面模板","可用"]]},
    settings: {title:"设置",subtitle:"管理应用外观、存储位置和数据安全。",icon:Settings,action:"",tabs:["外观","存储","数据备份","关于"],rows:[["外观主题","浅色 / 深色","跟随系统或手动选择","可配置"],["默认资源位置","本地磁盘","后续可添加 NAS","可配置"]]}
  };
  const c = config[page]; const Icon = c.icon;
  return <section className="content module-page">
    <div className="page-title-row"><div><div className="eyebrow">WORKSPACE / {c.title.toUpperCase()}</div><h1><Icon size={25}/>{c.title}</h1><p>{c.subtitle}</p></div>{c.action && <button className="primary-button"><Plus size={16}/>{c.action}</button>}</div>
    <div className="filter-row">{c.tabs.map((t,i)=><button className={i===0?"filter-tab selected":"filter-tab"} key={t}>{t}</button>)}<button className="filter-more"><ChevronDown size={14}/> 筛选</button></div>
    <div className="panel table-panel">
      <div className="table-toolbar"><span>{c.rows.length} 条记录 <small>· 示例数据，仅用于框架预览</small></span><button className="outline-button"><Upload size={15}/> 导入</button></div>
      <div className="data-table"><div className="table-head"><span>名称</span><span>分类 / 来源</span><span>内容 / 位置</span><span>状态</span><span/></div>
        {c.rows.filter(row => row.join(" ").toLowerCase().includes(query.toLowerCase())).map((row,i)=><div className="table-row" key={row[0]}><b>{row[0]}</b><span>{row[1]}</span><span>{row[2]}</span><span><em className={i===0?"state-blue":i===1?"state-orange":"state-green"}>{row[3]}</em></span><button className="icon-button small"><MoreHorizontal size={17}/></button></div>)}
      </div>
    </div>
    {page === "handouts" && <div className="editor-callout"><BookOpen size={20}/><div><b>A4 区块式讲义编辑器</b><p>后续接入 Markdown、LaTeX、SVG，以及题干、原题配图、解答、解答配图四类区块。</p></div><button className="outline-button">编辑器框架 <ArrowRight size={14}/></button></div>}
    {page === "courses" && <div className="editor-callout"><HardDrive size={20}/><div><b>存储位置与视频引用</b><p>原始视频保留在本地、NAS 或外接硬盘；素材仅保存视频时间段引用。</p></div><button className="outline-button" onClick={() => setPage("resources")}>存储管理 <ArrowRight size={14}/></button></div>}
  </section>;
}

export default App;