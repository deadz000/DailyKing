import { useState, useMemo } from 'react'
import { ChevronRight, X, Ban } from 'lucide-react'
import { useActivities } from '@/hooks/useActivities'
import { cn } from '@/lib/utils'

/** 进程名友好化映射 */
const PROCESS_ALIAS: Record<string, string> = {
  'WXWork.exe': '企业微信',
  'Weixin.exe': '微信',
  'Feishu.exe': '飞书',
  'Code.exe': 'Visual Studio Code',
  'msedge.exe': 'Microsoft Edge',
  'explorer.exe': 'Windows 资源管理器',
  'LockApp.exe': '锁屏 / 离开',
  'WindowsTerminal.exe': 'Windows Terminal',
  'Notion.exe': 'Notion',
  'ChatGPT.exe': 'ChatGPT',
}

function formatDuration(totalSec: number): string {
  const hours = Math.floor(totalSec / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

interface AppGroup {
  app_name: string
  friendly_name: string
  total_duration_sec: number
  items: Array<{ window_title: string; total_duration_sec: number }>
}

interface ActivityPanelProps {
  startDate?: string
  endDate?: string
}

export function ActivityPanel({ startDate, endDate }: ActivityPanelProps): React.JSX.Element {
  const { activities, loading, refetch } = useActivities(startDate, endDate)
  const [expanded, setExpanded] = useState(false)
  const [expandedApps, setExpandedApps] = useState<Set<string>>(new Set())
  const [removing, setRemoving] = useState<string | null>(null)
  const [blacklisting, setBlacklisting] = useState<string | null>(null)

  const groups = useMemo<AppGroup[]>(() => {
    const map = new Map<string, AppGroup>()
    for (const a of activities) {
      let group = map.get(a.app_name)
      if (!group) {
        group = {
          app_name: a.app_name,
          friendly_name: PROCESS_ALIAS[a.app_name] || a.app_name.replace(/\.exe$/i, ''),
          total_duration_sec: 0,
          items: [],
        }
        map.set(a.app_name, group)
      }
      group.total_duration_sec += a.total_duration_sec
      group.items.push({ window_title: a.window_title, total_duration_sec: a.total_duration_sec })
    }
    return Array.from(map.values()).sort((a, b) => b.total_duration_sec - a.total_duration_sec)
  }, [activities])

  const maxDuration = Math.max(...groups.map((g) => g.total_duration_sec), 1)

  const toggleApp = (appName: string): void => {
    setExpandedApps((prev) => {
      const next = new Set(prev)
      if (next.has(appName)) {
        next.delete(appName)
      } else {
        next.add(appName)
      }
      return next
    })
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card/40 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 animate-pulse rounded bg-muted" />
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        </div>
      </div>
    )
  }

  if (activities.length === 0) {
    return (
      <section className="rounded-xl border border-border bg-card/40 px-3.5 py-4 text-center">
        <p className="text-sm text-muted-foreground">👀 还没抓到活动记录</p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground/70">
          保持本程序运行，打开你要工作的窗口，<br/>
          我会自动帮你记录今天干了什么
        </p>
      </section>
    )
  }

  const handleDelete = async (appName: string, windowTitle: string): Promise<void> => {
    const key = `${appName}::${windowTitle}`
    setRemoving(key)
    // 阶段/历史视图删除范围内轨迹，今日视图删除今日轨迹
    await window.electronAPI.deleteTodayActivityByApp(appName, windowTitle, startDate, endDate)
    await refetch()
    setRemoving(null)
  }

  const handleBlacklist = async (appName: string): Promise<void> => {
    setBlacklisting(appName)
    const current = (await window.electronAPI.getSetting('customBlacklist')) as string[] | null
    const next = Array.isArray(current) ? [...current] : []
    if (!next.some((x) => x.toLowerCase() === appName.toLowerCase())) {
      next.push(appName)
      await window.electronAPI.setSetting('customBlacklist', next)
    }
    setBlacklisting(null)
    // 刷新后该进程轨迹会被黑名单过滤，从列表中消失
    await refetch()
  }

  const totalSec = activities.reduce((sum, a) => sum + a.total_duration_sec, 0)

  return (
    <section className="rounded-xl border border-border bg-card/40">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-2 px-3.5 py-3 text-left"
      >
        <ChevronRight
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
            expanded && 'rotate-90',
          )}
        />
        <span className="text-sm font-medium">今日轨迹</span>
        <span className="text-xs text-muted-foreground">
          {groups.length} 个应用 · 共 {formatDuration(totalSec)}
        </span>
        {expanded && (
          <span className="ml-auto text-[11px] text-muted-foreground">
            点击 ✕ 移除不想展示的轨迹
          </span>
        )}
      </button>

      {expanded && (
        <ul className="space-y-0.5 px-2 pb-2">
          {groups.map((group) => {
            const ratio = group.total_duration_sec / maxDuration
            return (
              <li key={group.app_name}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleApp(group.app_name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleApp(group.app_name)
                    }
                  }}
                  className="group relative w-full cursor-pointer overflow-hidden rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-accent/60"
                >
                  {/* 时长占比条 */}
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-primary/10"
                    style={{ width: `${Math.max(ratio * 100, 4)}%` }}
                    aria-hidden
                  />
                  <div className="relative flex items-center gap-2">
                    <ChevronRight
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform',
                        expandedApps.has(group.app_name) && 'rotate-90',
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {group.friendly_name}
                      {group.items.length > 1 && (
                        <span className="ml-1.5 text-[11px] text-muted-foreground">
                          {group.items.length} 个窗口
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatDuration(group.total_duration_sec)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleBlacklist(group.app_name)
                      }}
                      disabled={blacklisting === group.app_name}
                      title="加入黑名单，不再采集该进程"
                      className={cn(
                        'grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground transition-opacity hover:bg-destructive/20 hover:text-destructive',
                        'opacity-0 group-hover:opacity-100 disabled:opacity-50',
                      )}
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {/* 悬停显示原始进程名 */}
                  <div className="relative mt-0.5 ml-5 text-[11px] text-muted-foreground/60 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                    {group.app_name}
                  </div>
                </div>

                {expandedApps.has(group.app_name) && group.items.length > 1 && (
                  <div className="ml-6 mt-0.5 space-y-0.5">
                    {group.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="group/item flex items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-accent/40"
                      >
                        <p className="flex-1 min-w-0 truncate text-xs text-muted-foreground">
                          {item.window_title || '（无标题）'}
                        </p>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                          {formatDuration(item.total_duration_sec)}
                        </span>
                        <button
                          onClick={() => handleDelete(group.app_name, item.window_title)}
                          disabled={removing === `${group.app_name}::${item.window_title}`}
                          className={cn(
                            'grid h-5 w-5 shrink-0 place-items-center rounded text-muted-foreground transition-opacity hover:bg-destructive/20 hover:text-destructive',
                            'opacity-0 group-hover/item:opacity-100 disabled:opacity-50',
                          )}
                          title="移除该条轨迹"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
