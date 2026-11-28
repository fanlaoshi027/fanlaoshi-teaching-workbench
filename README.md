# 樊老师数学笔记 · 教学与内容运营工作台

跨平台桌面应用：**macOS 与 Windows 共用一套代码**。

## 技术路线
- Tauri 2：桌面容器
- React + TypeScript + Vite：统一前端
- Rust：本地业务命令与系统适配
- SQLite（rusqlite bundled）：本地数据
- FFmpeg：后续视频元数据与片段处理

## 当前已实现

- 桌面界面可读性优化两轮：提高正文/表格/辅助文字字号与控件尺寸，改善深色主题对比度、键盘焦点和窄窗口表格体验；使用系统字体回退栈
分支：develop/app-shell

- Tauri 2 工程骨架和主窗口
- 工作台首页及业务导航
- 课程、讲义、内容发布、学生、资源、设置页面骨架
- 浅色/深色主题切换
- SQLite 初始 schema 和数据库自动初始化
- 课程列表、新建、编辑、归档（软删除）命令
- 课程管理页面已连接 Tauri commands；浏览器预览使用醒目标记的临时演示模式
- 课程章节与课时目录第一版：新增、编辑、删除及课时备注，SQLite 持久化
- SQLite schema / 课程约束单元测试
- 自动生成 PNG / ICO / ICNS 应用图标
- WiX MSI 安装包配置为 zh-CN，解决中文资源 code page 问题

## 首次跨平台构建成功（2026-11-28）

GitHub Actions： https://github.com/fanlaoshi027/fanlaoshi-teaching-workbench/actions/runs/46124117189

构建源码提交：`f2fa1ea11a7fc635e322b375e1541bcfdb73c5c6`

- macOS：Universal DMG，构建成功
- Windows x64：MSI 构建成功
- Windows x64：NSIS EXE 安装程序构建成功
- 两个平台的前端生产构建、Rust 编译和 Tauri 安装包生成均通过
- 安装包已上传为 GitHub Actions artifacts，保留至 2027-02-26

**构建成功不等于完成签名、公证或真实设备安装验收。** 目前仍需在 Mac 和 Windows 设备上分别安装、启动并检查课程新建/编辑/归档与数据库持久化。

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
Apple 专业软件风格、舒适信息密度、沉稳钴蓝。功能以真实工作流为中心，先做可靠的核心闭环，不堆砌模块。普通代码提交不触发桌面构建；只在手动触发或 release tag 时进行完整构建。任何构建状态都以实际 CI 和本机运行结果为准。
