interface ActivitySummary {
  app_name: string
  window_title: string
  total_duration_sec: number
}

interface ElectronAPI {
  getTodayActivities: () => Promise<ActivitySummary[]>
  getActivitiesForRange: (startDate: string, endDate: string) => Promise<ActivitySummary[]>
  deleteTodayActivityByApp: (appName: string, windowTitle?: string, startDate?: string, endDate?: string) => Promise<number>
  onActivityUpdated: (callback: () => void) => () => void
  getSetting: (key: string) => Promise<unknown>
  setSetting: (key: string, value: unknown) => Promise<void>
  testApi: () => Promise<{ ok: boolean; error?: string }>
  fetchModels: () => Promise<{ ok: boolean; models?: string[]; error?: string }>
  generateReport: (ventText: string, style: string) => Promise<number>
  generatePeriodReport: (ventText: string, style: string, startDate: string, endDate: string) => Promise<number>
  cancelReport: () => Promise<void>
  onReportStreamChunk: (callback: (requestId: number, delta: string) => void) => () => void
  onReportStreamEnd: (callback: (requestId: number, fullContent: string) => void) => () => void
  onReportStreamError: (callback: (requestId: number, error: string) => void) => () => void
  getReportHistory: () => Promise<{
    id: number
    date: string
    vent_text: string
    style: string
    content: string
    created_at: string
    report_type: 'daily' | 'period'
    start_date: string | null
    end_date: string | null
  }[]>
  deleteReport: (id: number) => Promise<boolean>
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
