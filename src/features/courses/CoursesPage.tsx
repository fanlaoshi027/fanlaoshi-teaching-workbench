import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { Archive, BookOpen, LoaderCircle, Pencil, Plus, RefreshCw, Video, ListTree } from "lucide-react";
import CourseCatalogPage from "./CourseCatalogPage";

type Course = {
  id: number;
  title: string;
  grade: string;
  term: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

const demoCourses: Course[] = [
  { id: 1, title: "八上《大培优》", grade: "八年级", term: "上册", description: "逐题讲解课程", createdAt: "", updatedAt: "" },
  { id: 2, title: "七上数学系统课", grade: "七年级", term: "上册", description: "人教版同步课程", createdAt: "", updatedAt: "" }
];

export default function CoursesPage() {
  const desktop = isTauri();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(!desktop);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [grade, setGrade] = useState("八年级");
  const [term, setTerm] = useState("上册");
  const [description, setDescription] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      if (desktop) {
        const result = await invoke<Course[]>("list_courses");
        setCourses(result);
        setDemo(false);
      } else {
        setCourses(demoCourses);
        setDemo(true);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setGrade("八年级");
    setTerm("上册");
    setDescription("");
    setShowForm(false);
  }

  function editCourse(course: Course) {
    setEditingId(course.id);
    setTitle(course.title);
    setGrade(course.grade);
    setTerm(course.term);
    setDescription(course.description);
    setShowForm(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      if (desktop) {
        if (editingId === null) {
          await invoke<Course>("create_course", { title, grade, term, description });
        } else {
          await invoke<Course>("update_course", { id: editingId, title, grade, term, description });
        }
        await refresh();
      } else {
        const next = editingId === null
          ? [...courses, { id: Math.max(0, ...courses.map(c => c.id)) + 1, title: title.trim(), grade, term, description, createdAt: "", updatedAt: "" }]
          : courses.map(c => c.id === editingId ? { ...c, title: title.trim(), grade, term, description } : c);
        setCourses(next);
      }
      resetForm();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function archive(course: Course) {
    if (!window.confirm(`确定归档课程“${course.title}”吗？课程视频文件不会被删除。`)) return;
    try {
      if (desktop) {
        await invoke("archive_course", { id: course.id });
        await refresh();
      } else {
        setCourses(current => current.filter(c => c.id !== course.id));
      }
    } catch (e) {
      setError(String(e));
    }
  }

  if (selectedCourse) return <CourseCatalogPage course={selectedCourse} onBack={() => setSelectedCourse(null)} />;

  return <section className="content module-page">
    <div className="page-title-row">
      <div>
        <div className="eyebrow">WORKSPACE / COURSES</div>
        <h1><Video size={25}/>录播课程</h1>
        <p>先建立课程目录，再逐步添加章节、课时和视频资源。</p>
      </div>
      <button className="primary-button" onClick={() => { resetForm(); setShowForm(true); }}><Plus size={16}/>新建课程</button>
    </div>

    {demo && <div className="demo-notice">浏览器预览模式：当前修改仅保存在页面内存中。使用 Mac 或 Windows 桌面应用后，课程将写入本机 SQLite 数据库。</div>}
    {error && <div className="error-notice">{error}</div>}

    {showForm && <form className="course-form panel" onSubmit={submit}>
      <div className="form-heading"><div><b>{editingId === null ? "新建课程" : "编辑课程"}</b><small>课程资料保存在本机工作区</small></div></div>
      <div className="form-grid">
        <label>课程名称<input autoFocus maxLength={120} required value={title} onChange={e => setTitle(e.target.value)} placeholder="例如：八上《大培优》"/></label>
        <label>年级<select value={grade} onChange={e => setGrade(e.target.value)}><option>七年级</option><option>八年级</option><option>九年级</option><option>小学高年级</option><option>专题课程</option></select></label>
        <label>册别 / 学期<input value={term} onChange={e => setTerm(e.target.value)} placeholder="例如：上册 / 暑期"/></label>
        <label className="wide">课程备注<textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="可填写教材版本、课程说明等"/></label>
      </div>
      <div className="form-actions"><button type="button" className="outline-button" onClick={resetForm}>取消</button><button className="primary-button" disabled={saving}>{saving && <LoaderCircle size={15} className="spin"/>}{editingId === null ? "创建课程" : "保存修改"}</button></div>
    </form>}

    <div className="course-toolbar"><div><b>{courses.length}</b> 门课程 <span>· {demo ? "演示数据" : "本机数据库"}</span></div><button className="outline-button" onClick={() => void refresh()}><RefreshCw size={14}/>刷新</button></div>
    {loading ? <div className="empty-state"><LoaderCircle className="spin"/>正在读取课程…</div> :
      courses.length === 0 ? <div className="empty-state"><BookOpen size={30}/><b>还没有课程</b><span>点击右上角“新建课程”，建立第一门课程。</span></div> :
      <div className="course-list">{courses.map(course => <article className="course-card panel" key={course.id}>
        <div className="course-symbol"><Video size={20}/></div>
        <div className="course-info"><b>{course.title}</b><span>{course.grade} · {course.term || "未设置学期"}</span>{course.description && <small>{course.description}</small>}</div>
        <div className="course-actions"><button className="icon-button" title="管理章节与课时" onClick={() => setSelectedCourse(course)}><ListTree size={16}/></button><button className="icon-button" title="编辑课程" onClick={() => editCourse(course)}><Pencil size={16}/></button><button className="icon-button" title="归档课程" onClick={() => void archive(course)}><Archive size={16}/></button></div>
      </article>)}</div>
    }
    <div className="editor-callout"><BookOpen size={20}/><div><b>下一步：章节与课时</b><p>课程建档完成后，再为课程添加章节、课时，并关联原始视频和讲义。归档课程不会删除任何原始文件。</p></div></div>
  </section>;
}
