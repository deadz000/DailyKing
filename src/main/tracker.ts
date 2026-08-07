import { insertActivity, getWorkDay } from './database'
import { getWorkDayStartHour } from './store'
import { isBlacklisted } from './blacklist'

interface ActiveWinResult {
  title: string
  owner: {
    name: string
    processId: number
    path: string
  }
}

const POLL_INTERVAL_MS = 15_000
const POLL_DURATION_SEC = POLL_INTERVAL_MS / 1000

export class ActivityTracker {
  private timer: ReturnType<typeof setInterval> | null = null
  private onUpdate: (() => void) | null = null

  setOnUpdate(callback: () => void): void {
    this.onUpdate = callback
  }

  async start(): Promise<void> {
    await this.poll()
    this.timer = setInterval(() => this.poll(), POLL_INTERVAL_MS)
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  private async poll(): Promise<void> {
    try {
      const activeWin = await import('active-win')
      // Window titles need Screen Recording permission on macOS. URL collection is
      // not used, so skip the separate Accessibility permission prompt.
      const options =
        process.platform === 'darwin'
          ? { accessibilityPermission: false, screenRecordingPermission: true }
          : undefined
      const result = (await activeWin.default(options)) as ActiveWinResult | undefined
      if (!result) return

      const appName = result.owner.name
      const windowTitle = result.title || ''

      if (isBlacklisted(appName)) return

      const now = new Date()
      const date = getWorkDay(getWorkDayStartHour())

      insertActivity({
        date,
        app_name: appName,
        window_title: windowTitle,
        duration_sec: POLL_DURATION_SEC,
        recorded_at: now.toISOString()
      })

      this.onUpdate?.()
    } catch (err) {
      console.error('[ActivityTracker] poll error:', err)
    }
  }
}
