import { useState, useEffect, useCallback } from 'react'

interface ActivitySummary {
  app_name: string
  window_title: string
  total_duration_sec: number
}

export function useActivities(startDate?: string, endDate?: string) {
  const [activities, setActivities] = useState<ActivitySummary[]>([])
  const [loading, setLoading] = useState(true)

  const fetchActivities = useCallback(async () => {
    setLoading(true)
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
    fetchActivities()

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
