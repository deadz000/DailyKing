import { useState, useEffect } from 'react'
import { TitleBar } from '@/components/TitleBar'
import { SideNav, type ViewId } from '@/components/SideNav'
import { TodayView } from '@/components/TodayView'
import { ReportsView } from '@/components/ReportsView'
import { SettingsView } from '@/components/SettingsView'
import { OnBoarding } from '@/components/OnBoarding'
import { HelpModal } from '@/components/HelpModal'

function App(): React.JSX.Element {
  const [view, setView] = useState<ViewId>('today')
  const [onBoarded, setOnBoarded] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  useEffect(() => {
    window.electronAPI.getSetting('apiKey').then((val) => {
      const isOnboarded = val === '***set***'
      setOnBoarded(isOnboarded)
    })
    window.electronAPI.getSetting('hasSeenTutorial').then((seen) => {
      if (!seen) {
        setShowHelp(true)
      }
    })
    window.electronAPI.getSetting('theme').then((val) => {
      const t = val === 'light' ? 'light' : 'dark'
      setTheme(t)
      document.documentElement.classList.toggle('light', t === 'light')
    })
  }, [])

  const toggleTheme = (): void => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.classList.toggle('light', next === 'light')
    window.electronAPI.setSetting('theme', next)
  }

  useEffect(() => {
    const unsub = window.electronAPI.onNavigateSettings(() => {
      setView('settings')
    })
    return unsub
  }, [])

  return (
    <main className="flex h-svh w-full flex-col overflow-hidden bg-background">
      <TitleBar onHelp={() => setShowHelp(true)} theme={theme} onToggleTheme={toggleTheme} />

      {!onBoarded ? (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <OnBoarding onComplete={() => setOnBoarded(true)} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <SideNav active={view} onChange={setView} />
          <div className="min-w-0 flex-1 overflow-y-auto px-4 py-4" style={{ scrollbarGutter: 'stable' }}>
            {view === 'today' && <TodayView />}
            {view === 'reports' && <ReportsView />}
            {view === 'settings' && <SettingsView />}
          </div>
        </div>
      )}

      <footer className="shrink-0 border-t border-border py-2 text-center text-[11px] text-muted-foreground">
        拖拽标题栏移动窗口 · 关闭窗口最小化到托盘
      </footer>

      {showHelp && (
        <HelpModal
          onClose={() => {
            setShowHelp(false)
            window.electronAPI.setSetting('hasSeenTutorial', true)
          }}
        />
      )}
    </main>
  )
}

export default App
