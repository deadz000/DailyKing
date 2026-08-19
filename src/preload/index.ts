import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  getTodayActivities: (): Promise<Array<{ app_name: string; window_title: string; total_duration_sec: number }>> =>
    ipcRenderer.invoke('activity:get-today'),

  getActivitiesForRange: (
    startDate: string,
    endDate: string
  ): Promise<Array<{ app_name: string; window_title: string; total_duration_sec: number }>> =>
    ipcRenderer.invoke('activity:get-range', startDate, endDate),

  deleteTodayActivityByApp: (
    appName: string,
    windowTitle?: string,
    startDate?: string,
    endDate?: string
  ): Promise<number> => ipcRenderer.invoke('activity:delete-app', appName, windowTitle, startDate, endDate),

  onActivityUpdated: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('activity:updated', handler)
    return () => ipcRenderer.removeListener('activity:updated', handler)
  },

  getSetting: (key: string): Promise<unknown> => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: unknown): Promise<void> => ipcRenderer.invoke('settings:set', key, value),
  testApi: (): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('settings:test-api'),
  fetchModels: (): Promise<{ ok: boolean; models?: string[]; error?: string }> =>
    ipcRenderer.invoke('settings:fetch-models'),

  generateReport: (ventText: string, style: string): Promise<number> =>
    ipcRenderer.invoke('report:generate', ventText, style),

  generatePeriodReport: (ventText: string, style: string, startDate: string, endDate: string): Promise<number> =>
    ipcRenderer.invoke('report:generate-period', ventText, style, startDate, endDate),

  cancelReport: (): Promise<void> => ipcRenderer.invoke('report:cancel'),

  onReportStreamChunk: (callback: (requestId: number, delta: string) => void): (() => void) => {
    const handler = (_event: unknown, requestId: number, delta: string): void => callback(requestId, delta)
    ipcRenderer.on('report:stream-chunk', handler)
    return () => ipcRenderer.removeListener('report:stream-chunk', handler)
  },

  onReportStreamEnd: (callback: (requestId: number, fullContent: string) => void): (() => void) => {
    const handler = (_event: unknown, requestId: number, content: string): void => callback(requestId, content)
    ipcRenderer.on('report:stream-end', handler)
    return () => ipcRenderer.removeListener('report:stream-end', handler)
  },

  onReportStreamError: (callback: (requestId: number, error: string) => void): (() => void) => {
    const handler = (_event: unknown, requestId: number, error: string): void => callback(requestId, error)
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

  deleteReport: (id: number): Promise<boolean> => ipcRenderer.invoke('report:delete', id),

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
