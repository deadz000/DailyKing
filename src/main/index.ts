import { app, BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { TrayManager } from './tray'
import { ActivityTracker } from './tracker'
import { registerIpcHandlers, pushActivityUpdate } from './ipc'
import { closeDb } from './database'
import { autoUpdater } from 'electron-updater'

let mainWindow: BrowserWindow | null = null
let trayManager: TrayManager | null = null
let tracker: ActivityTracker | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 380,
    height: 600,
    show: false,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('blur', () => {
    mainWindow?.hide()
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
