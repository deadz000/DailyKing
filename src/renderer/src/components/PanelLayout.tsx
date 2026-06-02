import { ReactNode, useEffect, useState } from 'react'

interface PanelLayoutProps {
  children: ReactNode
  onSettingsClick?: () => void
}

export function PanelLayout({ children, onSettingsClick }: PanelLayoutProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 16)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div
      className={`flex flex-col h-screen bg-zinc-950 text-zinc-100 select-none overflow-hidden transition-all duration-200 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      }`}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-base">🐴</span>
          <h1 className="text-sm font-semibold tracking-tight">牛马日报王</h1>
        </div>
        <button
          onClick={onSettingsClick}
          className="text-zinc-600 hover:text-zinc-300 text-xs transition-colors"
        >
          设置
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-4 py-4">
        {children}
      </main>

      {/* Footer */}
      <footer className="px-4 py-2 border-t border-zinc-800 shrink-0">
        <p className="text-zinc-600 text-xs text-center">
          点击托盘图标打开 · 点击其他地方面板收起
        </p>
      </footer>
    </div>
  )
}
