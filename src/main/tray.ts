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
        click: () => this.showWindowCentered()
      },
      {
        label: '设置',
        click: () => {
          this.showWindowCentered()
          if (this.window) {
            this.window.webContents.send('navigate:settings')
          }
        }
      },
      { type: 'separator' },
      {
        label: '退出牛马日报王',
        click: () => {
          app.quit()
        }
      }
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
    const workArea = display.workArea

    let x = Math.round(trayBounds.x + trayBounds.width / 2 - winBounds.width / 2)
    const trayCenterY = trayBounds.y + trayBounds.height / 2
    const workAreaCenterY = workArea.y + workArea.height / 2
    let y = Math.round(
      trayCenterY < workAreaCenterY
        ? trayBounds.y + trayBounds.height
        : trayBounds.y - winBounds.height
    )

    x = Math.max(workArea.x, Math.min(x, workArea.x + workArea.width - winBounds.width))
    y = Math.max(workArea.y, Math.min(y, workArea.y + workArea.height - winBounds.height))

    this.window.setPosition(x, y)
    this.window.show()
    this.window.focus()
  }

  private showWindowCentered(): void {
    if (!this.window) return

    const display = screen.getPrimaryDisplay()
    const workArea = display.workArea
    const winBounds = this.window.getBounds()

    const x = Math.round(workArea.x + (workArea.width - winBounds.width) / 2)
    const y = Math.round(workArea.y + (workArea.height - winBounds.height) / 2)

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
