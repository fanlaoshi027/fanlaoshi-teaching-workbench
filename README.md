# 樊老师数学笔记 · 教学与内容运营工作台

跨平台桌面应用：**macOS 与 Windows 共用一套代码**。

## 技术路线
- Tauri 2：桌面容器
- React + TypeScript + Vite：统一前端
- Rust：本地业务命令与系统适配
- SQLite（rusqlite bundled）：本地数据
- FFmpeg：后续视频元数据与片段处理

## 当前已实现
分支：develop/app-shell

- Tauri 2 工程骨架和主窗口
- 工作台首页及业务导航
- 课程、讲义、内容发布、学生、资源、设置页面骨架
- 浅色/深色主题切换
- SQLite 初始 schema 和数据库自动初始化
- 课程列表、新建、编辑、归档（软删除）命令
- 课程管理页面已连接 Tauri commands；浏览器预览使用醒目标记的临时演示模式
- SQLite schema / 课程约束单元测试
- macOS / Windows GitHub Actions 构建配置（仍需排查 runner 启动失败并完成真实构建验证）

数据库位于系统应用数据目录，不放在安装目录。课程归档不删除视频文件。

## 当前未完成
章节/课时 CRUD、资源位置登记和扫描、NAS/外接硬盘访问、视频元数据与播放、视频片段导出、题库 CRUD、讲义编辑与 Word/PDF 导出、四平台发布数据、学生档案真实数据、备份恢复 UI。

## 开发环境
需要 Node.js 22、Rust stable 和 Tauri 对应平台构建依赖。

```bash
npm install
npm run dev
npm run build
npm run tauri dev
npm run tauri build
```

macOS 需要 Xcode Command Line Tools；Windows 需要 Microsoft C++ Build Tools 与 WebView2 Runtime。

## 开发原则
Apple 专业软件风格、舒适信息密度、沉稳钴蓝。功能以真实工作流为中心，先做可靠的核心闭环，不堆砌模块。任何构建状态都以实际 CI 和本机运行结果为准。
