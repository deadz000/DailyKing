import { ipcMain, BrowserWindow, app } from 'electron'
import { getTodaySummary, getActivitiesForDateRange, saveReport, getRecentReports, cleanupOldReports, deleteActivityByApp, getCurrentWorkDay } from './database'
import { getSetting, setSetting, getApiKey } from './store'
import { generateReport, generatePeriodReport } from './report'
import { isBlacklisted } from './blacklist'

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle('activity:get-today', () => {
    return getTodaySummary().filter((a) => !isBlacklisted(a.app_name))
  })

  ipcMain.handle('activity:get-range', (_event, startDate: string, endDate: string) => {
    return getActivitiesForDateRange(startDate, endDate).filter((a) => !isBlacklisted(a.app_name))
  })

  ipcMain.handle('activity:delete-app', (_event, appName: string, windowTitle?: string) => {
    const today = getCurrentWorkDay()
    return deleteActivityByApp(today, appName, windowTitle)
  })

  ipcMain.handle('settings:get', (_event, key: string) => {
    return getSetting(key)
  })

  ipcMain.handle('settings:set', (_event, key: string, value: unknown) => {
    setSetting(key, value)
  })

  ipcMain.handle('settings:test-api', async () => {
    const apiKey = getApiKey()
    if (!apiKey) return { ok: false, error: '请先配置 API Key' }
    try {
      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: 'hello' }],
          max_tokens: 5,
        }),
      })
      if (response.ok) return { ok: true }
      if (response.status === 401) return { ok: false, error: 'API Key 无效' }
      if (response.status === 402) return { ok: false, error: '账户余额不足' }
      return { ok: false, error: `API 错误 (${response.status})` }
    } catch (err) {
      return { ok: false, error: `网络错误: ${err instanceof Error ? err.message : '未知'}` }
    }
  })

  ipcMain.handle('report:generate', async (_event, ventText: string, style: string) => {
    await generateReport(ventText, style, {
      onChunk: (delta: string) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('report:stream-chunk', delta)
        }
      },
      onEnd: (fullContent: string) => {
        const today = getCurrentWorkDay()
        saveReport({
          date: today,
          vent_text: ventText,
          style: style,
          content: fullContent,
          created_at: new Date().toISOString(),
          report_type: 'daily',
          start_date: null,
          end_date: null,
        })
        cleanupOldReports(7)
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('report:stream-end', fullContent)
        }
      },
      onError: (error: string) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('report:stream-error', error)
        }
      },
    })
  })

  ipcMain.handle('report:generate-period', async (_event, ventText: string, style: string, startDate: string, endDate: string) => {
    await generatePeriodReport(ventText, style, startDate, endDate, {
      onChunk: (delta: string) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('report:stream-chunk', delta)
        }
      },
      onEnd: (fullContent: string) => {
        saveReport({
          date: startDate,
          vent_text: ventText,
          style: style,
          content: fullContent,
          created_at: new Date().toISOString(),
          report_type: 'period',
          start_date: startDate,
          end_date: endDate,
        })
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('report:stream-end', fullContent)
        }
      },
      onError: (error: string) => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.webContents.send('report:stream-error', error)
        }
      },
    })
  })

  ipcMain.handle('report:get-history', () => {
    return getRecentReports(7)
  })

  ipcMain.handle('settings:get-auto-start', () => {
    const loginSettings = app.getLoginItemSettings()
    return loginSettings.openAtLogin
  })

  ipcMain.handle('settings:set-auto-start', (_event, enabled: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enabled })
    setSetting('autoStart', enabled)
  })

  ipcMain.handle('window:minimize', () => {
    const win = BrowserWindow.getFocusedWindow()
    win?.minimize()
  })

  ipcMain.handle('window:close', () => {
    const win = BrowserWindow.getFocusedWindow()
    win?.close()
  })
}

export function pushActivityUpdate(mainWindow: BrowserWindow): void {
  if (!mainWindow.isDestroyed()) {
    mainWindow.webContents.send('activity:updated')
  }
}
