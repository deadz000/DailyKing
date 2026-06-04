interface ActivitySummary {
  app_name: string
  total_duration_sec: number
  window_titles: string[]
}

interface ElectronAPI {
  getTodayActivities: () => Promise<ActivitySummary[]>
  deleteTodayActivityByApp: (appName: string) => Promise<number>
  onActivityUpdated: (callback: () => void) => () => void
  getSetting: (key: string) => Promise<unknown>
  setSetting: (key: string, value: unknown) => Promise<void>
  testApi: () => Promise<{ ok: boolean; error?: string }>
  generateReport: (ventText: string, style: string) => Promise<void>
  onReportStreamChunk: (callback: (delta: string) => void) => () => void
  onReportStreamEnd: (callback: (fullContent: string) => void) => () => void
  onReportStreamError: (callback: (error: string) => void) => () => void
  getReportHistory: () => Promise<{
    id: number
    date: string
    vent_text: string
    style: string
    content: string
    created_at: string
  }[]>
  getAutoStart: () => Promise<boolean>
  setAutoStart: (enabled: boolean) => Promise<void>
  onNavigateSettings: (callback: () => void) => () => void
  minimizeWindow: () => Promise<void>
  closeWindow: () => Promise<void>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export {}
