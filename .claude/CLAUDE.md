# 牛马日报王 · Claude 项目上下文

## 项目概述

常驻 Windows 系统托盘的桌面效率工具。用户输入情绪化吐槽，结合自动采集的今日工作轨迹（active-win），通过 DeepSeek AI 流式生成专业工作日报。

**核心文档**
- 完整开发计划：`开发计划.md`
- 设计规格归档：`docs/superpowers/specs/2026-06-02-dailyking-design.md`

---

## 技术栈

| 层级 | 选型 |
|------|------|
| 桌面框架 | Electron |
| 构建工具 | electron-vite |
| 前端 | React + TypeScript + TailwindCSS + shadcn/ui |
| 活动监控 | active-win（主进程 dynamic import，pure ESM） |
| 轨迹存储 | better-sqlite3 |
| 配置存储 | electron-store（safeStorage 加密 API Key） |
| AI 接入 | DeepSeek API（流式 SSE） |
| 打包 | electron-builder（Windows NSIS） |

---

## 架构要点

**进程分工**
- Main Process：TrayManager / ActivityTracker / StoreManager / ReportManager / IPC Handlers
- Preload：contextBridge 白名单（`window.electronAPI.*`）
- Renderer：React UI 面板

**active-win 必须用 dynamic import**
```ts
// 正确写法（主进程）
const { activeWindow } = await import('active-win')
```

**AI 请求在主进程代理**（不在渲染进程直接调用），原因：API Key 安全 + 流式 chunk 通过 IPC push。

**窗口标题策略**：完整发送给 DeepSeek（含业务上下文），黑名单是唯一防线（两层过滤：采集时 + 发送前）。

---

## IPC 通道

| 通道 | 方向 | 用途 |
|------|------|------|
| `activity:get-today` | R→M→R | 今日活动摘要 |
| `activity:updated` | M→R push | 新轨迹实时推送 |
| `report:generate` | R→M | 触发 AI 生成 |
| `report:stream-chunk` | M→R push | 流式 token |
| `report:stream-end` | M→R push | 流式结束 |
| `report:stream-error` | M→R push | 流式错误 |
| `report:get-history` | R→M→R | 历史日报列表 |
| `settings:get` | R→M→R | 读配置 |
| `settings:set` | R→M | 写配置 |

---

## 目录结构

```
DailyKing/
├── src/
│   ├── main/
│   │   ├── index.ts          # 主进程入口
│   │   ├── tray.ts           # TrayManager
│   │   ├── tracker.ts        # ActivityTracker
│   │   ├── store.ts          # electron-store 配置
│   │   ├── database.ts       # better-sqlite3 操作
│   │   ├── report.ts         # DeepSeek streaming
│   │   └── ipc.ts            # IPC 通道注册
│   ├── preload/
│   │   └── index.ts          # contextBridge
│   └── renderer/
│       ├── main.tsx
│       ├── App.tsx
│       ├── components/
│       │   ├── PanelLayout.tsx
│       │   ├── ActivityPanel.tsx
│       │   ├── VentInput.tsx
│       │   ├── StylePicker.tsx
│       │   ├── ReportViewer.tsx
│       │   ├── HistoryList.tsx
│       │   ├── Markdown.tsx
│       │   ├── OnBoarding.tsx
│       │   ├── SettingsPanel.tsx
│       └── hooks/
│           ├── useReport.ts
│           └── useActivities.ts
├── resources/                # 图标资源
├── .claude/
│   └── CLAUDE.md             # 本文件
├── docs/superpowers/
│   ├── specs/
│   └── plans/
├── electron-builder.yml
├── electron.vite.config.ts
├── 开发计划.md
└── package.json
```

---

## Milestone 进度

- [x] M1 · 项目骨架 + Tray 弹窗框架
- [x] M2 · 后台静默监控 + 数据存储
- [x] M3 · 吐槽输入 + AI 日报生成
- [x] M4 · UI 打磨 + 历史日报 + 复制
- [x] M5 · 打包发布 + 开机自启

---

## 已知坑点

1. **active-win ESM**：主进程必须 `await import('active-win')`，不能 require
2. **electron-store v11 ESM**：`import Store from 'electron-store'` 在 CJS 编译后变成 `require()` 返回 `{ default: Constructor }`，需 fallback 处理 `.default`
3. **better-sqlite3 重编译**：安装后需 `electron-rebuild`，electron-vite 内置支持
4. **Tray 弹窗定位**：用 `Tray.getBounds()` + `screen.getDisplayNearestPoint()` 计算，多显示器下可能偏移
5. **Windows Defender 误报**：打包后无代码签名证书会被拦截，M5 阶段处理

---

## 开发约定

- 所有 IPC Handler 统一在 `src/main/ipc.ts` 注册
- 渲染进程**禁止**直接调用 Node.js API，只能通过 `window.electronAPI`
- DeepSeek API Key 只在主进程读取，不传给渲染进程
- 黑名单默认内置：微信、QQ、钉钉、Boss直聘、拉勾、B站、抖音、王者荣耀
- 日报三章节格式：【核心进展】【协同配合】【明日规划】
- 三种人设：大厂阿里味 / 务实外企风 / 卑微实习生风
