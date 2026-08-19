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
| `activity:get-range` | R→M→R | 日期范围活动摘要（已过滤黑名单） |
| `activity:updated` | M→R push | 新轨迹实时推送 |
| `activity:delete-app` | R→M→R | 删除轨迹；带 `startDate/endDate` 时删除范围内记录，否则删除今日 |
| `report:generate` | R→M | 触发 AI 生成，立即返回 `requestId`（不阻塞） |
| `report:generate-period` | R→M | 触发阶段报告生成，立即返回 `requestId` |
| `report:cancel` | R→M | 取消当前进行中的生成请求 |
| `report:stream-chunk` | M→R push | 流式 token（携带 `requestId`，渲染层按 ID 过滤防串台） |
| `report:stream-end` | M→R push | 流式结束（携带 `requestId`） |
| `report:stream-error` | M→R push | 流式错误（携带 `requestId`） |
| `report:get-history` | R→M→R | 历史报告列表 |
| `report:delete` | R→M→R | 删除单条历史报告 |
| `settings:get` / `settings:set` | R→M | 读/写配置 |
| `settings:test-api` | R→M→R | 测试 API 连通性（按所选协议构造请求） |
| `settings:fetch-models` | R→M→R | 获取可用模型列表（OpenAI 兼容协议） |
| `settings:get-auto-start` / `settings:set-auto-start` | R→M | 开机自启 |
| `window:minimize` / `window:close` | R→M | 窗口控制 |

## 主进程模块说明

| 文件 | 职责 |
|------|------|
| `index.ts` | 主进程入口：窗口创建、close 行为（最小化/退出）对话框、模块组装 |
| `tray.ts` | TrayManager：托盘图标、右键菜单、弹窗定位（`Tray.getBounds()` + `screen.getDisplayNearestPoint()`） |
| `tracker.ts` | ActivityTracker：轮询 active-win，写入 sqlite，触发 push |
| `database.ts` | better-sqlite3 操作：活动轨迹 / 日报存储 / 清理与删除 |
| `store.ts` | electron-store 配置：safeStorage 加密 API Key、API 地址/模型/协议、用户偏好 |
| `report.ts` | AI 流式请求（OpenAI 兼容 / Anthropic 双协议，fetch + SSE 解析，支持取消与超时） |
| `prompts.ts` | AI 提示词模板：三种人设（大厂阿里味 / 务实外企风 / 卑微实习生风）+ 三章节格式 |
| `blacklist.ts` | 黑名单模块：用户自定义黑名单，提供 `isBlacklisted()`（模糊匹配） |
| `ipc.ts` | 所有 IPC Handler 注册点 |

## 已知坑点

- **better-sqlite3 重编译**：安装后需 `electron-rebuild`，electron-vite 的 `externalizeDepsPlugin()` 已内置支持，但 `npm install` 后如果主进程报 native module 错误，运行 `npx electron-rebuild`。
- **Tray 弹窗定位**：多显示器下可能偏移，需要实际在扩展屏上测试。
- **Windows Defender 误报**：打包后无代码签名证书会被 SmartScreen 拦截，这是 NSIS + 无签名的正常行为。
- **NSIS 安装时应用运行导致失败**：安装程序检测到应用进程会提示手动关闭，若进程残留（被 close 拦截弹窗/hide）则安装失败退出。对策：`build/installer.nsh` 在安装/卸载前 `taskkill /F /IM dailyking.exe`；`index.ts` 中窗口不可见时收到 close 直接退出，不拦截。
- **winCodeSign 解压符号链接失败**：Windows 无符号链接权限（UAC 降权/未开开发者模式）时，electron-builder 下载 winCodeSign 后 7z 解压 darwin 下 .dylib 符号链接报错。对策：手动解压到 `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0`（windows 部分完整即可，darwin 仅 mac 签名用）。

## 业务约定

- 日报三章节格式：【核心进展】【协同配合】【明日规划】
- 黑名单仅由用户自定义（模糊匹配，轨迹视图可一键拉黑），无内置默认项
- API Key 只在主进程读取，绝不传给渲染进程
- 流式推送均携带 `requestId`，渲染层必须按当前请求 ID 过滤，禁止直接消费所有推送
