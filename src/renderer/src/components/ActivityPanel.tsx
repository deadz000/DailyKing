import { useState } from 'react'
import { useActivities } from '@/hooks/useActivities'

function formatDuration(totalSec: number): string {
  const hours = Math.floor(totalSec / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function ActivityPanel() {
  const { activities, loading } = useActivities()
  const [expanded, setExpanded] = useState(false)

  if (loading) {
    return (
      <div className="py-3">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-4 h-4 bg-zinc-700 rounded animate-pulse" />
          <div className="h-4 w-24 bg-zinc-700 rounded animate-pulse" />
        </div>
      </div>
    )
  }

  if (activities.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-zinc-400 text-sm">👀 还没抓到活动记录</p>
        <p className="text-zinc-600 text-xs mt-1.5 leading-relaxed">
          保持本程序运行，打开你要工作的窗口，<br/>
          我会自动帮你记录今天干了什么
        </p>
      </div>
    )
  }

  return (
    <div className="py-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 w-full text-left hover:bg-zinc-900 rounded px-2 py-1 -mx-2 transition-colors"
      >
        <span className="text-xs text-zinc-500">{expanded ? '▼' : '▶'}</span>
        <span className="text-xs text-zinc-400">
          今日轨迹 · {activities.length} 个应用
        </span>
      </button>

      {expanded && (
        <div className="mt-2 space-y-1">
          {activities.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 rounded"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-zinc-200 truncate">{item.app_name}</p>
                {item.window_titles.length > 0 && (
                  <p className="text-xs text-zinc-500 truncate">
                    {item.window_titles.slice(0, 3).join(' · ')}
                  </p>
                )}
              </div>
              <span className="text-xs text-zinc-400 ml-2 shrink-0">
                {formatDuration(item.total_duration_sec)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
