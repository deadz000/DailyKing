import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  getTodayActivities: (): Promise<Array<{ app_name: string; window_title: string; total_duration_sec: number }>> =>
    ipcRenderer.invoke('activity:get-today'),

  getActivitiesForRange: (
    startDate: string,
    endDate: string
  ): Promise<Array<{ app_name: string; window_title: string; total_duration_sec: number }>> =>
    ipcRenderer.invoke('activity:get-range', startDate, endDate),

  deleteTodayActivityByApp: (appName: string, windowTitle?: string): Promise<number> =>
    ipcRenderer.invoke('activity:delete-app', appName, windowTitle),

  onActivityUpdated: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('activity:updated', handler)
    return () => ipcRenderer.removeListener('activity:updated', handler)
  },

  getSetting: (key: string): Promise<unknown> => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: unknown): Promise<void> => ipcRenderer.invoke('settings:set', key, value),
  testApi: (): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('settings:test-api'),

  generateReport: (ventText: string, style: string): Promise<void> =>
    ipcRenderer.invoke('report:generate', ventText, style),

  generatePeriodReport: (ventText: string, style: string, startDate: string, endDate: string): Promise<void> =>
    ipcRenderer.invoke('report:generate-period', ventText, style, startDate, endDate),

  onReportStreamChunk: (callback: (delta: string) => void): (() => void) => {
    const handler = (_event: unknown, delta: string): void => callback(delta)
    ipcRenderer.on('report:stream-chunk', handler)
    return () => ipcRenderer.removeListener('report:stream-chunk', handler)
  },

  onReportStreamEnd: (callback: (fullContent: string) => void): (() => void) => {
    const handler = (_event: unknown, content: string): void => callback(content)
    ipcRenderer.on('report:stream-end', handler)
    return () => ipcRenderer.removeListener('report:stream-end', handler)
  },

  onReportStreamError: (callback: (error: string) => void): (() => void) => {
    const handler = (_event: unknown, error: string): void => callback(error)
    ipcRenderer.on('report:stream-error', handler)
    return () => ipcRenderer.removeListener('report:stream-error', handler)
  },

  getReportHistory: (): Promise<Array<{
    id: number
    date: string
    vent_text: string
    style: string
    content: string
    created_at: string
  }>> => ipcRenderer.invoke('report:get-history'),

  getAutoStart: (): Promise<boolean> => ipcRenderer.invoke('settings:get-auto-start'),
  setAutoStart: (enabled: boolean): Promise<void> => ipcRenderer.invoke('settings:set-auto-start', enabled),

  onNavigateSettings: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('navigate:settings', handler)
    return () => ipcRenderer.removeListener('navigate:settings', handler)
  },

  minimizeWindow: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
  closeWindow: (): Promise<void> => ipcRenderer.invoke('window:close'),
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electronAPI', electronAPI)
  } catch (error) {
    console.error(error)
  }
}
