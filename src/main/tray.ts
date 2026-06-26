import { Tray, BrowserWindow, screen, nativeImage, Menu, app } from 'electron'
import path from 'path'

export class TrayManager {
  private tray: Tray | null = null
  private window: BrowserWindow | null = null

  create(window: BrowserWindow): void {
    this.window = window

    const iconPath = path.join(__dirname, '../../resources/tray-icon.png')
    const icon = nativeImage.createFromPath(iconPath)
    this.tray = new Tray(icon.resize({ width: 16, height: 16 }))

    this.tray.setToolTip('牛马日报王')
    this.tray.on('click', () => this.toggleWindow())

    const contextMenu = Menu.buildFromTemplate([
      {
        label: '打开主界面',
        click: () => this.showWindowCentered(),
      },
      {
        label: '设置',
        click: () => {
          this.showWindowCentered()
          if (this.window) {
            this.window.webContents.send('navigate:settings')
          }
        },
      },
      { type: 'separator' },
      {
        label: '退出牛马日报王',
        click: () => {
          if (this.window) {
            ;(this.window as any)._isQuitting = true
          }
          app.quit()
        },
      },
    ])
    this.tray.setContextMenu(contextMenu)
  }

  private toggleWindow(): void {
    if (!this.window || !this.tray) return

    if (this.window.isVisible()) {
      this.window.hide()
    } else {
      this.showWindow()
    }
  }

  private showWindow(): void {
    if (!this.window || !this.tray) return

    const trayBounds = this.tray.getBounds()
    const display = screen.getDisplayNearestPoint({
      x: trayBounds.x,
      y: trayBounds.y
    })

    const winBounds = this.window.getBounds()
    const displayBounds = display.bounds

    // Center window horizontally over tray icon
    let x = Math.round(trayBounds.x + trayBounds.width / 2 - winBounds.width / 2)
    // Position window above tray (Windows taskbar is at bottom)
    const y = Math.round(trayBounds.y - winBounds.height)

    // Clamp x to stay within display
    x = Math.max(displayBounds.x, Math.min(x, displayBounds.x + displayBounds.width - winBounds.width))

    this.window.setPosition(x, y)
    this.window.show()
    this.window.focus()
  }

  private showWindowCentered(): void {
    if (!this.window) return

    const display = screen.getPrimaryDisplay()
    const displayBounds = display.bounds
    const winBounds = this.window.getBounds()

    const x = Math.round(displayBounds.x + (displayBounds.width - winBounds.width) / 2)
    const y = Math.round(displayBounds.y + (displayBounds.height - winBounds.height) / 2)

    this.window.setPosition(x, y)
    this.window.show()
    this.window.focus()
  }

  destroy(): void {
    this.tray?.destroy()
    this.tray = null
    this.window = null
  }
}
