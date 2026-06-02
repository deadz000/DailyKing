import { Tray, BrowserWindow, screen, nativeImage } from 'electron'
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

  destroy(): void {
    this.tray?.destroy()
    this.tray = null
    this.window = null
  }
}
