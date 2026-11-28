# 更新记录

## 2026-11-28 — App Shell / SQLite Milestone

- 建立 Tauri 2 + React + TypeScript + Vite 跨平台桌面工程。
- 完成工作台首页与业务导航骨架。
- 增加课程管理真实页面：列表、新建、编辑、归档。
- 增加 Rust Tauri commands 与 rusqlite bundled SQLite。
- 数据库首次启动自动创建于应用数据目录。
- 建立课程、章节、课时、存储位置、媒体资源和视频片段基础表。
- 课程归档采用软删除，不操作原始媒体文件。
- 增加 SQLite schema 与完整性单元测试。
- GitHub Actions 的 macOS/Windows 任务曾在 runner 分配前失败，尚未取得有效编译日志；构建状态仍为待验证。自动 push 构建已改为手动触发或 release tag，避免开发期间每次提交都产生失败任务。
