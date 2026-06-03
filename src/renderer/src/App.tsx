import { useState, useEffect } from 'react'
import { PanelLayout } from '@/components/PanelLayout'
import { ActivityPanel } from '@/components/ActivityPanel'
import { VentInput } from '@/components/VentInput'
import { StylePicker } from '@/components/StylePicker'
import { ReportViewer } from '@/components/ReportViewer'
import { SettingsPanel } from '@/components/SettingsPanel'
import { HistoryList } from '@/components/HistoryList'
import { OnBoarding } from '@/components/OnBoarding'
import { Button } from '@/components/ui/button'
import { useReport } from '@/hooks/useReport'

function App() {
  const [style, setStyle] = useState('alibaba')
  const [showSettings, setShowSettings] = useState(false)
  const [onBoarded, setOnBoarded] = useState(false)
  const { status, content, error, generate, reset } = useReport()

  useEffect(() => {
    window.electronAPI.getSetting('apiKey').then((val) => {
      setOnBoarded(val === '***set***')
    })
  }, [])

  useEffect(() => {
    const unsub = window.electronAPI.onNavigateSettings(() => {
      setShowSettings(true)
    })
    return unsub
  }, [])

  const handleSubmit = (ventText: string): void => {
    generate(ventText, style)
  }

  const isGenerating = status === 'generating'

  return (
    <PanelLayout
      onSettingsClick={() => setShowSettings(!showSettings)}
    >
      {!onBoarded ? (
        <OnBoarding onComplete={() => {
          window.electronAPI.getSetting('apiKey').then((val) => {
            setOnBoarded(val === '***set***')
          })
        }} />
      ) : showSettings ? (
        <SettingsPanel open={showSettings} onClose={() => setShowSettings(false)} />
      ) : (
        <div className="space-y-3">
          <ActivityPanel />

          <div className="border-t border-zinc-800 pt-3">
            <StylePicker value={style} onChange={setStyle} disabled={isGenerating} />
          </div>

          <VentInput onSubmit={handleSubmit} disabled={isGenerating} />

          {error && (
            <div className="bg-red-950/50 border border-red-900 rounded-md px-3 py-2">
              <p className="text-xs text-red-400">{error}</p>
              <button onClick={reset} className="text-xs text-red-300 underline mt-1">
                重试
              </button>
            </div>
          )}

          <ReportViewer content={content} isGenerating={isGenerating} />

          {status === 'done' && (
            <Button onClick={reset} size="sm" variant="outline" className="w-full">
              重新生成
            </Button>
          )}

          <HistoryList />
        </div>
      )}
    </PanelLayout>
  )
}

export default App
