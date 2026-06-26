import { app, BrowserWindow, shell, dialog } from 'electron'
import path, { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { TrayManager } from './tray'
import { ActivityTracker } from './tracker'
import { registerIpcHandlers, pushActivityUpdate } from './ipc'
import { closeDb } from './database'
import { autoUpdater } from 'electron-updater'
import { getCloseAction, setCloseAction, getCustomBlacklist } from './store'
import { setCustomBlacklist as syncBlacklistModule } from './blacklist'

let mainWindow: BrowserWindow | null = null
let trayManager: TrayManager | null = null
let tracker: ActivityTracker | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 680,
    minWidth: 400,
    minHeight: 500,
    show: false,
    frame: false,
    skipTaskbar: false,
    icon: path.join(__dirname, '../../resources/icon.ico'),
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
    if (!mainWindow || (mainWindow as any)._isQuitting) return

    const action = getCloseAction()

    if (action === 'minimize') {
      e.preventDefault()
      mainWindow.hide()
      return
    }

    if (action === 'quit') {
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
        checkboxChecked: false,
      })
      .then(({ response, checkboxChecked }) => {
        if (!mainWindow) return

        if (checkboxChecked) {
          setCloseAction(response === 1 ? 'quit' : 'minimize')
        }

        if (response === 1) {
          ;(mainWindow as any)._isQuitting = true
          app.quit()
        } else {
          mainWindow.hide()
        }
      })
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

    if (!is.dev) {
      autoUpdater.checkForUpdatesAndNotify()
    }
  }
})

app.on('window-all-closed', () => {
  tracker?.stop()
  trayManager?.destroy()
  closeDb()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  tracker?.stop()
  closeDb()
})
