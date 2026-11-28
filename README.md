# 樊老师数学笔记 · 教学与内容运营工作台

跨平台桌面应用，目标是 **macOS 与 Windows 共用一套代码**。

## 技术路线
- Tauri 2：桌面容器
- React + TypeScript + Vite：统一前端
- Rust：本地能力与后续业务服务
- SQLite：后续本地数据持久化
- FFmpeg：后续视频信息与片段导出

## 当前实现：应用框架阶段
分支：`develop/app-shell`

- macOS/Windows 共用的 Tauri 2 工程骨架
- 左侧导航、顶部工具栏、工作台首页
- 录播课程、题库讲义、内容发布、学生档案、资源管理、设置页面骨架
- 浅色/深色主题切换入口
- 桌面打包配置和 GitHub Actions 双平台构建工作流

当前页面中的课程、讲义、学生和素材是**静态示例数据**，仅用于框架预览，不是真实数据，也没有持久化。

## 尚未实现
数据库、真实文件导入、NAS/外接硬盘扫描、视频播放与片段导出、题库 CRUD、Markdown/LaTeX/SVG 讲义编辑、Word/PDF 导出、封面生成、平台发布记录和学生学情数据。

## 开发环境
需要 Node.js 22、Rust stable 和 Tauri 对应平台构建依赖。

```bash
npm install
npm run dev
npm run build
npm run tauri dev
npm run tauri build
```

macOS 需要 Xcode Command Line Tools；Windows 需要 Microsoft C++ Build Tools 和 WebView2 Runtime。

## 设计原则
Apple 专业软件风格、舒适信息密度、沉稳钴蓝、浅色/深色主题。坚持不过度设计、逻辑自洽、实用优先。先完成可靠的核心业务闭环，不为功能数量而堆砌模块。
