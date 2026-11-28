use rusqlite::{params, Connection};
use serde::Serialize;
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Course {
    pub id: i64,
    pub title: String,
    pub grade: String,
    pub term: String,
    pub description: String,
    pub created_at: String,
    pub updated_at: String,
}

fn database_path(app: &AppHandle) -> Result<PathBuf, String> {
    let mut dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    dir.push("teaching-workbench.sqlite3");
    Ok(dir)
}

fn connect(app: &AppHandle) -> Result<Connection, String> {
    let path = database_path(app)?;
    let conn = Connection::open(path).map_err(|e| e.to_string())?;
    conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;")
        .map_err(|e| e.to_string())?;
    migrate(&conn)?;
    Ok(conn)
}

fn migrate(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS courses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL CHECK(length(trim(title)) > 0),
            grade TEXT NOT NULL DEFAULT '',
            term TEXT NOT NULL DEFAULT '',
            description TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_courses_updated_at ON courses(updated_at DESC);

        CREATE TABLE IF NOT EXISTS chapters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_chapters_course_order ON chapters(course_id, sort_order);

        CREATE TABLE IF NOT EXISTS lessons (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 0,
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_lessons_chapter_order ON lessons(chapter_id, sort_order);

        CREATE TABLE IF NOT EXISTS storage_locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            kind TEXT NOT NULL CHECK(kind IN ('local','smb','webdav','external')),
            root_uri TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'unknown',
            last_checked_at TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS media_assets (
            id TEXT PRIMARY KEY,
            display_name TEXT NOT NULL,
            media_kind TEXT NOT NULL DEFAULT 'video',
            file_size INTEGER,
            duration_ms INTEGER,
            checksum TEXT,
            availability TEXT NOT NULL DEFAULT 'unknown',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            deleted_at TEXT
        );

        CREATE TABLE IF NOT EXISTS media_asset_locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            media_asset_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
            storage_location_id INTEGER REFERENCES storage_locations(id) ON DELETE SET NULL,
            relative_path TEXT NOT NULL,
            last_seen_at TEXT,
            UNIQUE(media_asset_id, storage_location_id, relative_path)
        );

        CREATE TABLE IF NOT EXISTS lesson_media_refs (
            lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
            media_asset_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
            sort_order INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(lesson_id, media_asset_id)
        );

        CREATE TABLE IF NOT EXISTS video_segments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            media_asset_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
            title TEXT NOT NULL DEFAULT '',
            start_ms INTEGER NOT NULL CHECK(start_ms >= 0),
            end_ms INTEGER NOT NULL CHECK(end_ms > start_ms),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        INSERT OR IGNORE INTO schema_migrations(version) VALUES (1);"
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn list_courses(app: AppHandle) -> Result<Vec<Course>, String> {
    let conn = connect(&app)?;
    let mut stmt = conn.prepare(
        "SELECT id, title, grade, term, description, created_at, updated_at
         FROM courses WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC"
    ).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([], |row| Ok(Course {
        id: row.get(0)?, title: row.get(1)?, grade: row.get(2)?, term: row.get(3)?,
        description: row.get(4)?, created_at: row.get(5)?, updated_at: row.get(6)?,
    })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_course(app: AppHandle, title: String, grade: String, term: String, description: String) -> Result<Course, String> {
    let clean_title = title.trim();
    if clean_title.is_empty() { return Err("课程名称不能为空".into()); }
    if clean_title.chars().count() > 120 { return Err("课程名称不能超过 120 个字符".into()); }
    let conn = connect(&app)?;
    conn.execute(
        "INSERT INTO courses(title, grade, term, description) VALUES (?1, ?2, ?3, ?4)",
        params![clean_title, grade.trim(), term.trim(), description.trim()]
    ).map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    conn.query_row(
        "SELECT id, title, grade, term, description, created_at, updated_at FROM courses WHERE id=?1",
        [id],
        |row| Ok(Course { id: row.get(0)?, title: row.get(1)?, grade: row.get(2)?, term: row.get(3)?, description: row.get(4)?, created_at: row.get(5)?, updated_at: row.get(6)? })
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_course(app: AppHandle, id: i64, title: String, grade: String, term: String, description: String) -> Result<Course, String> {
    let clean_title = title.trim();
    if clean_title.is_empty() { return Err("课程名称不能为空".into()); }
    let conn = connect(&app)?;
    let changed = conn.execute(
        "UPDATE courses SET title=?1, grade=?2, term=?3, description=?4, updated_at=CURRENT_TIMESTAMP
         WHERE id=?5 AND deleted_at IS NULL",
        params![clean_title, grade.trim(), term.trim(), description.trim(), id]
    ).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("课程不存在或已删除".into()); }
    conn.query_row(
        "SELECT id, title, grade, term, description, created_at, updated_at FROM courses WHERE id=?1",
        [id],
        |row| Ok(Course { id: row.get(0)?, title: row.get(1)?, grade: row.get(2)?, term: row.get(3)?, description: row.get(4)?, created_at: row.get(5)?, updated_at: row.get(6)? })
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn archive_course(app: AppHandle, id: i64) -> Result<(), String> {
    let conn = connect(&app)?;
    let changed = conn.execute(
        "UPDATE courses SET deleted_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP WHERE id=?1 AND deleted_at IS NULL",
        [id]
    ).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("课程不存在或已归档".into()); }
    Ok(())
}


#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Chapter {
    pub id: i64,
    pub course_id: i64,
    pub title: String,
    pub sort_order: i64,
    pub lesson_count: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Lesson {
    pub id: i64,
    pub chapter_id: i64,
    pub title: String,
    pub sort_order: i64,
    pub notes: String,
}

#[tauri::command]
fn list_chapters(app: AppHandle, course_id: i64) -> Result<Vec<Chapter>, String> {
    let conn = connect(&app)?;
    let mut stmt = conn.prepare(
        "SELECT ch.id, ch.course_id, ch.title, ch.sort_order,
                (SELECT COUNT(*) FROM lessons le WHERE le.chapter_id = ch.id)
         FROM chapters ch
         INNER JOIN courses co ON co.id = ch.course_id
         WHERE ch.course_id = ?1 AND co.deleted_at IS NULL
         ORDER BY ch.sort_order ASC, ch.id ASC"
    ).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([course_id], |row| Ok(Chapter {
        id: row.get(0)?, course_id: row.get(1)?, title: row.get(2)?,
        sort_order: row.get(3)?, lesson_count: row.get(4)?,
    })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_chapter(app: AppHandle, course_id: i64, title: String) -> Result<Chapter, String> {
    let clean = title.trim();
    if clean.is_empty() { return Err("章节名称不能为空".into()); }
    if clean.chars().count() > 120 { return Err("章节名称不能超过 120 个字符".into()); }
    let conn = connect(&app)?;
    let order: i64 = conn.query_row(
        "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM chapters WHERE course_id = ?1",
        [course_id], |row| row.get(0)
    ).map_err(|e| e.to_string())?;
    let changed = conn.execute(
        "INSERT INTO chapters(course_id, title, sort_order) SELECT ?1, ?2, ?3
         WHERE EXISTS(SELECT 1 FROM courses WHERE id=?1 AND deleted_at IS NULL)",
        params![course_id, clean, order]
    ).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("课程不存在或已归档".into()); }
    let id = conn.last_insert_rowid();
    conn.query_row(
        "SELECT id, course_id, title, sort_order, 0 FROM chapters WHERE id=?1",
        [id], |row| Ok(Chapter { id: row.get(0)?, course_id: row.get(1)?, title: row.get(2)?, sort_order: row.get(3)?, lesson_count: row.get(4)? })
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_chapter(app: AppHandle, id: i64, title: String) -> Result<Chapter, String> {
    let clean = title.trim();
    if clean.is_empty() { return Err("章节名称不能为空".into()); }
    if clean.chars().count() > 120 { return Err("章节名称不能超过 120 个字符".into()); }
    let conn = connect(&app)?;
    let changed = conn.execute("UPDATE chapters SET title=?1, updated_at=CURRENT_TIMESTAMP WHERE id=?2", params![clean, id])
        .map_err(|e| e.to_string())?;
    if changed == 0 { return Err("章节不存在".into()); }
    conn.query_row(
        "SELECT ch.id, ch.course_id, ch.title, ch.sort_order,
                (SELECT COUNT(*) FROM lessons le WHERE le.chapter_id=ch.id)
         FROM chapters ch WHERE ch.id=?1",
        [id], |row| Ok(Chapter { id: row.get(0)?, course_id: row.get(1)?, title: row.get(2)?, sort_order: row.get(3)?, lesson_count: row.get(4)? })
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_chapter(app: AppHandle, id: i64) -> Result<(), String> {
    let conn = connect(&app)?;
    let changed = conn.execute("DELETE FROM chapters WHERE id=?1", [id]).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("章节不存在".into()); }
    Ok(())
}

#[tauri::command]
fn list_lessons(app: AppHandle, chapter_id: i64) -> Result<Vec<Lesson>, String> {
    let conn = connect(&app)?;
    let mut stmt = conn.prepare(
        "SELECT id, chapter_id, title, sort_order, notes
         FROM lessons WHERE chapter_id=?1 ORDER BY sort_order ASC, id ASC"
    ).map_err(|e| e.to_string())?;
    let rows = stmt.query_map([chapter_id], |row| Ok(Lesson {
        id: row.get(0)?, chapter_id: row.get(1)?, title: row.get(2)?,
        sort_order: row.get(3)?, notes: row.get(4)?,
    })).map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command]
fn create_lesson(app: AppHandle, chapter_id: i64, title: String, notes: String) -> Result<Lesson, String> {
    let clean = title.trim();
    if clean.is_empty() { return Err("课时名称不能为空".into()); }
    if clean.chars().count() > 160 { return Err("课时名称不能超过 160 个字符".into()); }
    let conn = connect(&app)?;
    let order: i64 = conn.query_row(
        "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM lessons WHERE chapter_id=?1",
        [chapter_id], |row| row.get(0)
    ).map_err(|e| e.to_string())?;
    let changed = conn.execute(
        "INSERT INTO lessons(chapter_id, title, sort_order, notes)
         SELECT ?1, ?2, ?3, ?4 WHERE EXISTS(SELECT 1 FROM chapters WHERE id=?1)",
        params![chapter_id, clean, order, notes.trim()]
    ).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("所属章节不存在".into()); }
    let id = conn.last_insert_rowid();
    conn.query_row(
        "SELECT id, chapter_id, title, sort_order, notes FROM lessons WHERE id=?1",
        [id], |row| Ok(Lesson { id: row.get(0)?, chapter_id: row.get(1)?, title: row.get(2)?, sort_order: row.get(3)?, notes: row.get(4)? })
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn update_lesson(app: AppHandle, id: i64, title: String, notes: String) -> Result<Lesson, String> {
    let clean = title.trim();
    if clean.is_empty() { return Err("课时名称不能为空".into()); }
    if clean.chars().count() > 160 { return Err("课时名称不能超过 160 个字符".into()); }
    let conn = connect(&app)?;
    let changed = conn.execute(
        "UPDATE lessons SET title=?1, notes=?2, updated_at=CURRENT_TIMESTAMP WHERE id=?3",
        params![clean, notes.trim(), id]
    ).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("课时不存在".into()); }
    conn.query_row(
        "SELECT id, chapter_id, title, sort_order, notes FROM lessons WHERE id=?1",
        [id], |row| Ok(Lesson { id: row.get(0)?, chapter_id: row.get(1)?, title: row.get(2)?, sort_order: row.get(3)?, notes: row.get(4)? })
    ).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_lesson(app: AppHandle, id: i64) -> Result<(), String> {
    let conn = connect(&app)?;
    let changed = conn.execute("DELETE FROM lessons WHERE id=?1", [id]).map_err(|e| e.to_string())?;
    if changed == 0 { return Err("课时不存在".into()); }
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            let _ = connect(&handle).map_err(std::io::Error::other)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![list_courses, create_course, update_course, archive_course, list_chapters, create_chapter, update_chapter, delete_chapter, list_lessons, create_lesson, update_lesson, delete_lesson])
        .run(tauri::generate_context!())
        .expect("启动樊老师数学工作台失败");
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::Connection;

    #[test]
    fn initial_schema_is_created_and_versioned() {
        let conn = Connection::open_in_memory().unwrap();
        migrate(&conn).unwrap();
        let version: i64 = conn.query_row(
            "SELECT MAX(version) FROM schema_migrations", [], |row| row.get(0)
        ).unwrap();
        assert_eq!(version, 1);
        let tables: i64 = conn.query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('courses','chapters','lessons','storage_locations','media_assets','video_segments')",
            [], |row| row.get(0)
        ).unwrap();
        assert_eq!(tables, 6);
    }

    #[test]
    fn course_title_must_not_be_blank() {
        let conn = Connection::open_in_memory().unwrap();
        migrate(&conn).unwrap();
        let result = conn.execute("INSERT INTO courses(title) VALUES ('   ')", []);
        assert!(result.is_err());
    }

    #[test]
    fn archived_courses_are_soft_deleted() {
        let conn = Connection::open_in_memory().unwrap();
        migrate(&conn).unwrap();
        conn.execute("INSERT INTO courses(title) VALUES ('测试课程')", []).unwrap();
        conn.execute("UPDATE courses SET deleted_at=CURRENT_TIMESTAMP WHERE id=1", []).unwrap();
        let visible: i64 = conn.query_row(
            "SELECT COUNT(*) FROM courses WHERE deleted_at IS NULL", [], |row| row.get(0)
        ).unwrap();
        let retained: i64 = conn.query_row(
            "SELECT COUNT(*) FROM courses", [], |row| row.get(0)
        ).unwrap();
        assert_eq!(visible, 0);
        assert_eq!(retained, 1);
    }

    #[test]
    fn chapters_and_lessons_keep_order_and_cascade_with_course() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
        migrate(&conn).unwrap();
        conn.execute("INSERT INTO courses(title) VALUES ('八上大培优')", []).unwrap();
        conn.execute("INSERT INTO chapters(course_id, title, sort_order) VALUES (1, '第一章', 0), (1, '第二章', 1)", []).unwrap();
        conn.execute("INSERT INTO lessons(chapter_id, title, sort_order) VALUES (1, '第1讲', 0), (1, '第2讲', 1)", []).unwrap();

        let chapter_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM chapters WHERE course_id=1", [], |row| row.get(0)
        ).unwrap();
        let lesson_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM lessons WHERE chapter_id=1", [], |row| row.get(0)
        ).unwrap();
        assert_eq!(chapter_count, 2);
        assert_eq!(lesson_count, 2);

        conn.execute("DELETE FROM courses WHERE id=1", []).unwrap();
        let remaining: i64 = conn.query_row(
            "SELECT COUNT(*) FROM chapters WHERE course_id=1", [], |row| row.get(0)
        ).unwrap();
        assert_eq!(remaining, 0);
    }
}
