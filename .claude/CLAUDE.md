# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

常驻 Windows 系统托盘的桌面效率工具（"牛马日报王"）。用户输入情绪化吐槽，结合自动采集的今日工作轨迹（active-win），通过 DeepSeek AI 流式生成专业工作日报。

## 常用命令

```bash
npm run dev              # 开发模式（electron-vite，含 HMR）
npm run build            # 类型检查 + 生产构建
npm run typecheck        # 仅类型检查（node + web 两个 tsconfig）
npm run typecheck:node   # 仅主进程 / preload 类型检查
npm run typecheck:web    # 仅渲染进程类型检查
npm run lint             # ESLint
npm run format           # Prettier 格式化
npm run start            # 预览生产构建
npm run build:win        # 打包 Windows NSIS 安装程序
```

## 架构

**进程分工**
- **Main Process** (`src/main/`)：TrayManager / ActivityTracker / StoreManager / ReportManager / IPC Handlers
- **Preload** (`src/preload/`)：contextBridge 白名单（`window.electronAPI.*`）
- **Renderer** (`src/renderer/src/`，注意嵌套 `src`，`@` 路径别名指向这里)：React UI 面板

**关键约束**

1. **active-win 必须用 dynamic import**（pure ESM，主进程编译后是 CJS）：
   ```ts
   const { activeWindow } = await import('active-win')
   ```

2. **electron-store v11 ESM 兼容**：`import Store from 'electron-store'` 在 CJS 编译后变成 `require()` 返回 `{ default: Constructor }`，需要 fallback 处理 `.default`。

3. **AI 请求必须在主进程代理**（不在渲染进程直接调用）：API Key 安全 + 流式 chunk 通过 IPC push。

4. **窗口标题策略**：完整发送给 DeepSeek（含业务上下文），黑名单是唯一防线（两层过滤：`tracker.ts` 采集时 + `ipc.ts` 发送前）。

5. **渲染进程禁止直接调用 Node.js API**，只能通过 `window.electronAPI`。

6. **所有 IPC Handler 统一在 `src/main/ipc.ts` 注册**，便于审查通道白名单。

## IPC 通道

| 通道 | 方向 | 用途 |
|------|------|------|
| `activity:get-today` | R→M→R | 今日活动摘要（已过滤黑名单） |
| `activity:updated` | M→R push | 新轨迹实时推送 |
| `activity:delete-app` | R→M→R | 删除某应用今日全部轨迹 |
| `report:generate` | R→M | 触发 AI 生成 |
| `report:stream-chunk` | M→R push | 流式 token |
| `report:stream-end` | M→R push | 流式结束 |
| `report:stream-error` | M→R push | 流式错误 |
| `report:get-history` | R→M→R | 历史日报列表 |
| `settings:get` / `settings:set` | R→M | 读/写配置 |
| `settings:test-api` | R→M→R | 测试 DeepSeek API Key 连通性 |
| `settings:get-auto-start` / `settings:set-auto-start` | R→M | 开机自启 |
| `window:minimize` / `window:close` | R→M | 窗口控制 |

## 主进程模块说明

| 文件 | 职责 |
|------|------|
| `index.ts` | 主进程入口：窗口创建、close 行为（最小化/退出）对话框、模块组装 |
| `tray.ts` | TrayManager：托盘图标、右键菜单、弹窗定位（`Tray.getBounds()` + `screen.getDisplayNearestPoint()`） |
| `tracker.ts` | ActivityTracker：轮询 active-win，写入 sqlite，触发 push |
| `database.ts` | better-sqlite3 操作：活动轨迹 / 日报存储 |
| `store.ts` | electron-store 配置：safeStorage 加密 API Key、用户偏好 |
| `report.ts` | DeepSeek 流式请求（fetch + SSE 解析） |
| `prompts.ts` | AI 提示词模板：三种人设（大厂阿里味 / 务实外企风 / 卑微实习生风）+ 三章节格式 |
| `blacklist.ts` | 黑名单模块：内置 + 用户自定义黑名单合并，提供 `isBlacklisted()` |
| `ipc.ts` | 所有 IPC Handler 注册点 |

## 已知坑点

- **better-sqlite3 重编译**：安装后需 `electron-rebuild`，electron-vite 的 `externalizeDepsPlugin()` 已内置支持，但 `npm install` 后如果主进程报 native module 错误，运行 `npx electron-rebuild`。
- **Tray 弹窗定位**：多显示器下可能偏移，需要实际在扩展屏上测试。
- **Windows Defender 误报**：打包后无代码签名证书会被 SmartScreen 拦截，这是 NSIS + 无签名的正常行为。

## 业务约定

- 日报三章节格式：【核心进展】【协同配合】【明日规划】
- 黑名单默认内置：微信、QQ、钉钉、Boss直聘、拉勾、B站、抖音、王者荣耀
- DeepSeek API Key 只在主进程读取，绝不传给渲染进程
