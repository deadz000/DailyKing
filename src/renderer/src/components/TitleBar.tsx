import { HelpCircle, Minus, X, Moon, Sun } from 'lucide-react'

interface TitleBarProps {
  onHelp: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
}

export function TitleBar({ onHelp, theme, onToggleTheme }: TitleBarProps): React.JSX.Element {
  return (
    <header
      className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-background/80 px-3 backdrop-blur select-none"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-md bg-primary/15 text-sm">
          🐴
        </span>
        <span className="text-sm font-semibold tracking-tight">牛马日报王</span>
      </div>
      <div
        className="flex items-center gap-0.5"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <button
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
          className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <button
          onClick={onHelp}
          aria-label="使用指南"
          className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
        <button
          onClick={() => window.electronAPI.minimizeWindow()}
          aria-label="最小化"
          className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={() => window.electronAPI.closeWindow()}
          aria-label="关闭"
          className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/90 hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
