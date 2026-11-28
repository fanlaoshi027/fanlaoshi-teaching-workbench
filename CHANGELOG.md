# 更新记录

## 2026-11-28 — 第二轮界面可读性与视觉细节

- 将表格、筛选、状态标签、辅助说明等残留小字统一提升至至少 12px；强调信息层级。
- 增强表格行高、输入控件高度与可读性；窄窗口下表格可横向滚动，避免内容挤压。
- 调整深色主题下快捷入口、状态标签、提示条的对比度。
- 增加键盘焦点可见状态、禁用状态反馈和减少动态效果偏好支持。
- 继续保持现有模块结构，不增加业务功能；待后续批量构建后进行双平台实机检查。

## 2026-11-28 — 桌面界面可读性优化

- 整体提高导航、正文、表格、表单、卡片和状态栏字号。
- 加大常用按钮、输入框、导航项和卡片的点击高度与内边距。
- 统一中文字体回退栈，移除 Google Fonts 在线导入，减少离线启动时的外部字体依赖。
- 保持沉稳钴蓝配色与现有页面结构，不增加新模块。
- 本次为样式层修改，待下一轮集中构建并在 Mac / Windows 实机复测。

## 2026-11-28 — 首次 macOS / Windows 双平台构建成功

- GitHub Actions run：46124117189
- 构建源码提交：f2fa1ea11a7fc635e322b375e1541bcfdb73c5c6
- macOS Universal DMG 构建成功并上传 artifact。
- Windows x64 MSI 与 NSIS EXE 均构建成功并上传 artifact。
- 修复 Tauri lib.rs 根模块中的 command 函数不应声明为 pub 的问题。
- 增加 build.rs，在 Tauri 构建前生成 PNG、ICO、ICNS 应用图标。
- WiX MSI 语言设置为 zh-CN，解决默认 1252 code page 无法处理中文产品名的问题。
- 修复 Vite 配置缺少 @types/node 的前端构建问题。
- Rust cache 工作区指向 src-tauri。
- GitHub Actions 增加构建产物上传；普通 push 不触发构建，保留手动触发和 release tag 触发。

## 2026-11-28 — App Shell / SQLite Milestone

- 建立 Tauri 2 + React + TypeScript + Vite 跨平台桌面工程。
- 完成工作台首页与业务导航骨架。
- 增加课程管理真实页面：列表、新建、编辑、归档。
- 增加 Rust Tauri commands 与 rusqlite bundled SQLite。
- 数据库首次启动自动创建于应用数据目录。
- 建立课程、章节、课时、存储位置、媒体资源和视频片段基础表。
- 课程归档采用软删除，不操作原始媒体文件。
- 增加 SQLite schema 与完整性单元测试。
