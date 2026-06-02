import { useState, useEffect, useCallback } from 'react'

interface ActivitySummary {
  app_name: string
  total_duration_sec: number
  window_titles: string[]
}

export function useActivities() {
  const [activities, setActivities] = useState<ActivitySummary[]>([])
  const [loading, setLoading] = useState(true)

  const fetchActivities = useCallback(async () => {
    try {
      const data = await window.electronAPI.getTodayActivities()
      setActivities(data)
    } catch (err) {
      console.error('[useActivities] fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchActivities()

    const cleanup = window.electronAPI.onActivityUpdated(() => {
      fetchActivities()
    })

    return cleanup
  }, [fetchActivities])

  return { activities, loading, refetch: fetchActivities }
}
