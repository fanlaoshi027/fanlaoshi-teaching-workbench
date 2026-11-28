import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { ArrowLeft, BookOpen, ChevronRight, FileText, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";

type Course = { id: number; title: string; grade: string; term: string; description: string };
type Chapter = { id: number; courseId: number; title: string; sortOrder: number; lessonCount: number };
type Lesson = { id: number; chapterId: number; title: string; sortOrder: number; notes: string };

const demoChapters: Chapter[] = [
  { id: 1, courseId: 1, title: "第十五章 整式的乘法", sortOrder: 0, lessonCount: 2 },
  { id: 2, courseId: 1, title: "第十六章 因式分解", sortOrder: 1, lessonCount: 1 }
];
const demoLessons: Lesson[] = [
  { id: 1, chapterId: 1, title: "第26讲 整式的乘法", sortOrder: 0, notes: "板块1：幂的运算" },
  { id: 2, chapterId: 1, title: "第27讲 乘法公式", sortOrder: 1, notes: "平方差公式与完全平方公式" },
  { id: 3, chapterId: 2, title: "第28讲 因式分解", sortOrder: 0, notes: "提公因式法与公式法" }
];

export default function CourseCatalogPage({ course, onBack }: { course: Course; onBack: () => void }) {
  const desktop = isTauri();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [chapterForm, setChapterForm] = useState(false);
  const [chapterEditingId, setChapterEditingId] = useState<number | null>(null);
  const [chapterTitle, setChapterTitle] = useState("");
  const [lessonForm, setLessonForm] = useState(false);
  const [lessonEditingId, setLessonEditingId] = useState<number | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonNotes, setLessonNotes] = useState("");

  async function refreshChapters() {
    setLoading(true); setError("");
    try {
      const result = desktop ? await invoke<Chapter[]>("list_chapters", { courseId: course.id }) : demoChapters.map(x => ({ ...x, courseId: course.id }));
      setChapters(result);
      setSelectedChapterId(current => current && result.some(x => x.id === current) ? current : (result[0]?.id ?? null));
    } catch (e) { setError(String(e)); }
    finally { setLoading(false); }
  }
  async function refreshLessons(chapterId: number) {
    try {
      const result = desktop ? await invoke<Lesson[]>("list_lessons", { chapterId }) : demoLessons.filter(x => x.chapterId === chapterId);
      setLessons(result);
    } catch (e) { setError(String(e)); }
  }
  useEffect(() => { void refreshChapters(); }, [course.id]);
  useEffect(() => {
    if (selectedChapterId === null) setLessons([]);
    else void refreshLessons(selectedChapterId);
  }, [selectedChapterId]);

  function resetChapterForm() { setChapterForm(false); setChapterEditingId(null); setChapterTitle(""); }
  function editChapter(chapter: Chapter) { setChapterEditingId(chapter.id); setChapterTitle(chapter.title); setChapterForm(true); }
  async function saveChapter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!chapterTitle.trim()) return;
    setSaving(true); setError("");
    try {
      if (desktop) {
        if (chapterEditingId === null) await invoke("create_chapter", { courseId: course.id, title: chapterTitle });
        else await invoke("update_chapter", { id: chapterEditingId, title: chapterTitle });
      } else if (chapterEditingId === null) {
        setChapters(current => [...current, { id: Math.max(0, ...current.map(x => x.id)) + 1, courseId: course.id, title: chapterTitle.trim(), sortOrder: current.length, lessonCount: 0 }]);
      } else {
        setChapters(current => current.map(x => x.id === chapterEditingId ? { ...x, title: chapterTitle.trim() } : x));
      }
      resetChapterForm(); if (desktop) await refreshChapters();
    } catch (e) { setError(String(e)); }
    finally { setSaving(false); }
  }
  async function removeChapter(chapter: Chapter) {
    if (!window.confirm("删除章节“" + chapter.title + "”？该章节下的课时目录也会一起删除，原始视频文件不会被删除。")) return;
    try {
      if (desktop) await invoke("delete_chapter", { id: chapter.id });
      setChapters(current => current.filter(x => x.id !== chapter.id));
      if (selectedChapterId === chapter.id) setSelectedChapterId(null);
      if (desktop) await refreshChapters();
    } catch (e) { setError(String(e)); }
  }

  function resetLessonForm() { setLessonForm(false); setLessonEditingId(null); setLessonTitle(""); setLessonNotes(""); }
  function editLesson(lesson: Lesson) { setLessonEditingId(lesson.id); setLessonTitle(lesson.title); setLessonNotes(lesson.notes); setLessonForm(true); }
  async function saveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!lessonTitle.trim() || selectedChapterId === null) return;
    setSaving(true); setError("");
    try {
      if (desktop) {
        if (lessonEditingId === null) await invoke("create_lesson", { chapterId: selectedChapterId, title: lessonTitle, notes: lessonNotes });
        else await invoke("update_lesson", { id: lessonEditingId, title: lessonTitle, notes: lessonNotes });
      } else if (lessonEditingId === null) {
        setLessons(current => [...current, { id: Math.max(0, ...current.map(x => x.id)) + 1, chapterId: selectedChapterId, title: lessonTitle.trim(), sortOrder: current.length, notes: lessonNotes.trim() }]);
        setChapters(current => current.map(x => x.id === selectedChapterId ? { ...x, lessonCount: x.lessonCount + 1 } : x));
      } else {
        setLessons(current => current.map(x => x.id === lessonEditingId ? { ...x, title: lessonTitle.trim(), notes: lessonNotes.trim() } : x));
      }
      resetLessonForm();
      if (desktop) { await refreshLessons(selectedChapterId); await refreshChapters(); }
    } catch (e) { setError(String(e)); }
    finally { setSaving(false); }
  }
  async function removeLesson(lesson: Lesson) {
    if (!window.confirm("删除课时“" + lesson.title + "”？原始视频文件不会被删除。")) return;
    try {
      if (desktop) await invoke("delete_lesson", { id: lesson.id });
      setLessons(current => current.filter(x => x.id !== lesson.id));
      if (!desktop) setChapters(current => current.map(x => x.id === lesson.chapterId ? { ...x, lessonCount: Math.max(0, x.lessonCount - 1) } : x));
      if (desktop) await refreshChapters();
    } catch (e) { setError(String(e)); }
  }

  const selectedChapter = chapters.find(x => x.id === selectedChapterId);
  return <section className="content module-page">
    <div className="page-title-row catalog-title">
      <div><div className="eyebrow">COURSES / CURRICULUM</div><h1><BookOpen size={25}/>课程章节目录</h1><p>{course.title} · {course.grade} · {course.term}</p></div>
      <button className="outline-button" onClick={onBack}><ArrowLeft size={16}/>返回课程</button>
    </div>
    {!desktop && <div className="demo-notice">浏览器预览模式：章节和课时仅为演示数据，桌面应用中会保存到本机数据库。</div>}
    {error && <div className="error-notice">{error}</div>}
    <div className="catalog-layout">
      <section className="panel catalog-chapters">
        <div className="catalog-panel-heading"><div><b>章节目录</b><small>{chapters.length} 个章节</small></div>
          <button className="primary-button" onClick={() => { setChapterEditingId(null); setChapterTitle(""); setChapterForm(true); }}><Plus size={15}/>添加章节</button>
        </div>
        {chapterForm && <form className="inline-editor" onSubmit={saveChapter}>
          <label>{chapterEditingId === null ? "章节名称" : "修改章节名称"}<input autoFocus required maxLength={120} value={chapterTitle} onChange={e => setChapterTitle(e.target.value)} placeholder="例如：第十五章 整式的乘法"/></label>
          <div className="form-actions"><button type="button" className="outline-button" onClick={resetChapterForm}>取消</button><button className="primary-button" disabled={saving}>保存</button></div>
        </form>}
        {loading ? <div className="catalog-empty"><LoaderCircle className="spin"/>正在读取章节…</div> :
          chapters.length === 0 ? <div className="catalog-empty"><BookOpen size={24}/><b>还没有章节</b><span>先添加课程的第一个章节。</span></div> :
          <div className="chapter-list">{chapters.map((chapter,index) => <div key={chapter.id} className={selectedChapterId === chapter.id ? "chapter-item selected" : "chapter-item"}>
            <button className="chapter-select" onClick={() => { setSelectedChapterId(chapter.id); resetLessonForm(); }}>
              <span className="chapter-index">{String(index + 1).padStart(2,"0")}</span>
              <span className="chapter-name"><b>{chapter.title}</b><small>{chapter.lessonCount} 个课时</small></span><ChevronRight size={16}/>
            </button>
            <div className="chapter-actions">
              <button className="icon-button small" title="编辑章节" onClick={() => editChapter(chapter)}><Pencil size={14}/></button>
              <button className="icon-button small" title="删除章节" onClick={() => void removeChapter(chapter)}><Trash2 size={14}/></button>
            </div>
          </div>)}</div>}
      </section>
      <section className="panel catalog-lessons">
        <div className="catalog-panel-heading"><div><b>{selectedChapter?.title ?? "课时列表"}</b><small>{selectedChapter ? lessons.length + " 个课时" : "先从左侧选择一个章节"}</small></div>
          <button className="primary-button" disabled={!selectedChapter} onClick={() => { setLessonEditingId(null); setLessonTitle(""); setLessonNotes(""); setLessonForm(true); }}><Plus size={15}/>添加课时</button>
        </div>
        {lessonForm && <form className="inline-editor" onSubmit={saveLesson}>
          <label>课时名称<input autoFocus required maxLength={160} value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} placeholder="例如：第26讲 整式的乘法"/></label>
          <label>备注 / 板块说明<textarea rows={2} value={lessonNotes} onChange={e => setLessonNotes(e.target.value)} placeholder="例如：板块1 幂的运算"/></label>
          <div className="form-actions"><button type="button" className="outline-button" onClick={resetLessonForm}>取消</button><button className="primary-button" disabled={saving}>保存课时</button></div>
        </form>}
        {!selectedChapter ? <div className="catalog-empty"><BookOpen size={26}/><b>选择一个章节</b><span>课时会按章节分别管理。</span></div> :
          lessons.length === 0 ? <div className="catalog-empty"><FileText size={26}/><b>该章节还没有课时</b><span>添加课时后，再关联视频和讲义资料。</span></div> :
          <div className="lesson-list">{lessons.map((lesson,index) => <article className="lesson-item" key={lesson.id}>
            <span className="lesson-index">{String(index + 1).padStart(2,"0")}</span>
            <div className="lesson-copy"><b>{lesson.title}</b>{lesson.notes && <small>{lesson.notes}</small>}</div>
            <div className="lesson-actions"><button className="icon-button small" title="编辑课时" onClick={() => editLesson(lesson)}><Pencil size={14}/></button><button className="icon-button small" title="删除课时" onClick={() => void removeLesson(lesson)}><Trash2 size={14}/></button></div>
          </article>)}</div>}
      </section>
    </div>
  </section>;
}
