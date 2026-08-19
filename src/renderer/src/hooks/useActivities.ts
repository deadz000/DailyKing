import { useState, useEffect, useCallback } from 'react'

interface ActivitySummary {
  app_name: string
  window_title: string
  total_duration_sec: number
}

export function useActivities(startDate?: string, endDate?: string): {
  activities: ActivitySummary[]
  loading: boolean
  refetch: () => Promise<void>
} {
  const [activities, setActivities] = useState<ActivitySummary[]>([])
  const [loading, setLoading] = useState(true)

  const fetchActivities = useCallback(async () => {
    // 仅在首次加载时显示骨架：后续刷新（删除/拉黑/实时推送）静默更新，
    // 避免列表被替换为骨架导致内容高度骤变、滚动位置被钳制回顶部
    try {
      let data: ActivitySummary[]
      if (startDate && endDate) {
        data = await window.electronAPI.getActivitiesForRange(startDate, endDate)
      } else {
        data = await window.electronAPI.getTodayActivities()
      }
      setActivities(data)
    } catch (err) {
      console.error('[useActivities] fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => {
    // 微任务中触发，避免 effect 同步 setState 造成级联渲染
    void Promise.resolve().then(() => fetchActivities())

    // Only listen for real-time updates in daily mode
    if (!startDate && !endDate) {
      const cleanup = window.electronAPI.onActivityUpdated(() => {
        fetchActivities()
      })
      return cleanup
    }
    return undefined
  }, [fetchActivities, startDate, endDate])

  return { activities, loading, refetch: fetchActivities }
}
