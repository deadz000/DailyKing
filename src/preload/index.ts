import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  getTodayActivities: (): Promise<Array<{ app_name: string; total_duration_sec: number; window_titles: string[] }>> =>
    ipcRenderer.invoke('activity:get-today'),

  onActivityUpdated: (callback: () => void): (() => void) => {
    const handler = (): void => callback()
    ipcRenderer.on('activity:updated', handler)
    return () => ipcRenderer.removeListener('activity:updated', handler)
  },

  getSetting: (key: string): Promise<unknown> => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: unknown): Promise<void> => ipcRenderer.invoke('settings:set', key, value),
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electronAPI', electronAPI)
  } catch (error) {
    console.error(error)
  }
}
