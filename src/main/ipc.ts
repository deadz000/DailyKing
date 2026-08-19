import { ipcMain, BrowserWindow, app } from 'electron'
import { getTodaySummary, getActivitiesForDateRange, saveReport, getRecentReports, cleanupOldReports, deleteActivityByApp, deleteActivityByAppRange, deleteReport, getCurrentWorkDay } from './database'
import { getSetting, setSetting, getApiKey, getApiProtocol, getModel } from './store'
import { generateReport, generatePeriodReport, cancelActiveReport, fetchAvailableModels, buildChatUrl, readErrorDetail } from './report'
import { isBlacklisted } from './blacklist'

/** 自增请求 ID：用于区分多次 AI 生成请求的流式推送，防止串台 */
let reportSeq = 0

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  function sendStream(channel: string, requestId: number, payload: unknown): void {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send(channel, requestId, payload)
    }
  }

  ipcMain.handle('activity:get-today', () => {
    return getTodaySummary().filter((a) => !isBlacklisted(a.app_name))
  })

  ipcMain.handle('activity:get-range', (_event, startDate: string, endDate: string) => {
    return getActivitiesForDateRange(startDate, endDate).filter((a) => !isBlacklisted(a.app_name))
  })

  ipcMain.handle('activity:delete-app', (_event, appName: string, windowTitle?: string, startDate?: string, endDate?: string) => {
    if (startDate && endDate) {
      return deleteActivityByAppRange(startDate, endDate, appName, windowTitle)
    }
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
      const protocol = getApiProtocol()
      let response: Response
      if (protocol === 'anthropic') {
        response = await fetch(buildChatUrl('anthropic'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: getModel(),
            max_tokens: 5,
            messages: [{ role: 'user', content: 'hello' }],
          }),
        })
      } else {
        response = await fetch(buildChatUrl('openai'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: getModel(),
            messages: [{ role: 'user', content: 'hello' }],
            max_tokens: 5,
          }),
        })
      }
      if (response.ok) return { ok: true }
      const detail = await readErrorDetail(response)
      const suffix = detail ? `：${detail}` : ''
      if (response.status === 401) return { ok: false, error: 'API Key 无效' }
      if (response.status === 402) return { ok: false, error: '账户余额不足' }
      if (response.status === 404) {
        return { ok: false, error: `接口路径不存在 (404)${suffix}，请检查 API 地址是否包含 /v1 且协议匹配` }
      }
      return { ok: false, error: `API 错误 (${response.status})${suffix}` }
    } catch (err) {
      return { ok: false, error: `网络错误: ${err instanceof Error ? err.message : '未知'}` }
    }
  })

  ipcMain.handle('settings:fetch-models', () => {
    return fetchAvailableModels()
  })

  ipcMain.handle('report:generate', (_event, ventText: string, style: string) => {
    const requestId = ++reportSeq
    cancelActiveReport()
    void generateReport(ventText, style, {
      onChunk: (delta: string) => {
        sendStream('report:stream-chunk', requestId, delta)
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
        sendStream('report:stream-end', requestId, fullContent)
      },
      onError: (error: string) => {
        sendStream('report:stream-error', requestId, error)
      },
    })
    return requestId
  })

  ipcMain.handle('report:generate-period', (_event, ventText: string, style: string, startDate: string, endDate: string) => {
    const requestId = ++reportSeq
    cancelActiveReport()
    void generatePeriodReport(ventText, style, startDate, endDate, {
      onChunk: (delta: string) => {
        sendStream('report:stream-chunk', requestId, delta)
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
        sendStream('report:stream-end', requestId, fullContent)
      },
      onError: (error: string) => {
        sendStream('report:stream-error', requestId, error)
      },
    })
    return requestId
  })

  ipcMain.handle('report:cancel', () => {
    cancelActiveReport()
  })

  ipcMain.handle('report:get-history', () => {
    return getRecentReports(7)
  })

  ipcMain.handle('report:delete', (_event, id: number) => {
    return deleteReport(id)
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
