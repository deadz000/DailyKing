import { ipcMain, BrowserWindow } from 'electron'
import { getTodaySummary } from './database'

export function registerIpcHandlers(_mainWindow: BrowserWindow): void {
  ipcMain.handle('activity:get-today', () => {
    return getTodaySummary()
  })

  ipcMain.handle('settings:get', (_event, _key: string) => {
    return null
  })

  ipcMain.handle('settings:set', (_event, _key: string, _value: unknown) => {
  })
}

export function pushActivityUpdate(mainWindow: BrowserWindow): void {
  if (!mainWindow.isDestroyed()) {
    mainWindow.webContents.send('activity:updated')
  }
}
