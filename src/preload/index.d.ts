interface ActivitySummary {
  app_name: string
  total_duration_sec: number
  window_titles: string[]
}

interface ElectronAPI {
  getTodayActivities: () => Promise<ActivitySummary[]>
  onActivityUpdated: (callback: () => void) => () => void
  getSetting: (key: string) => Promise<unknown>
  setSetting: (key: string, value: unknown) => Promise<void>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
