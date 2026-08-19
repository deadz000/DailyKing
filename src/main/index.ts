import { app, BrowserWindow, shell, dialog } from 'electron'
import path, { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { TrayManager } from './tray'
import { ActivityTracker } from './tracker'
import { registerIpcHandlers, pushActivityUpdate } from './ipc'
import { closeDb, cleanupOldActivities } from './database'
import { autoUpdater } from 'electron-updater'
import { getCloseAction, setCloseAction, getCustomBlacklist } from './store'
import { setCustomBlacklist as syncBlacklistModule } from './blacklist'

let mainWindow: BrowserWindow | null = null
let trayManager: TrayManager | null = null
let tracker: ActivityTracker | null = null
let isQuitting = false

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 680,
    minWidth: 400,
    minHeight: 500,
    show: false,
    frame: false,
    skipTaskbar: false,
    icon: path.join(
      __dirname,
      process.platform === 'win32' ? '../../resources/icon.ico' : '../../resources/icon.png'
    ),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('close', (e) => {
    if (!mainWindow || isQuitting) return

    const action = getCloseAction()

    // 窗口不可见（托盘常驻）时收到关闭请求：直接干净退出进程。
    // 覆盖系统关机 / 安装程序替换 / 卸载等外部关闭场景，
    // 避免被「最小化到托盘」或询问弹窗拦截导致进程残留，安装/卸载失败
    if (!mainWindow.isVisible()) {
      isQuitting = true
      app.quit()
      return
    }

    if (action === 'minimize') {
      e.preventDefault()
      mainWindow.hide()
      return
    }

    if (action === 'quit') {
      e.preventDefault()
      isQuitting = true
      app.quit()
      return
    }

    e.preventDefault()
    dialog
      .showMessageBox(mainWindow, {
        type: 'question',
        buttons: ['最小化到托盘', '退出程序'],
        defaultId: 0,
        cancelId: 0,
        title: '牛马日报王',
        message: '你要最小化到托盘还是退出程序？',
        checkboxLabel: '以后不再提示',
        checkboxChecked: false
      })
      .then(({ response, checkboxChecked }) => {
        if (!mainWindow) return

        if (checkboxChecked) {
          setCloseAction(response === 1 ? 'quit' : 'minimize')
        }

        if (response === 1) {
          isQuitting = true
          app.quit()
        } else {
          mainWindow.hide()
        }
      })
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.setName('牛马日报王')

app.whenReady().then(async () => {
  syncBlacklistModule(getCustomBlacklist())
  createWindow()

  if (mainWindow) {
    registerIpcHandlers(mainWindow)

    trayManager = new TrayManager()
    trayManager.create(mainWindow)

    tracker = new ActivityTracker()
    tracker.setOnUpdate(() => {
      if (mainWindow) pushActivityUpdate(mainWindow)
    })
    await tracker.start()

    // 启动时清理过期活动数据，防止数据库无限膨胀
    cleanupOldActivities(30)

    if (!is.dev) {
      autoUpdater.checkForUpdatesAndNotify()
    }
  }
})

app.on('activate', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show()
    mainWindow.focus()
  }
})

app.on('window-all-closed', () => {
  app.quit()
})

app.on('before-quit', () => {
  isQuitting = true
  tracker?.stop()
  trayManager?.destroy()
  closeDb()
})
