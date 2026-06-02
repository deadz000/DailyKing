import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const [apiKey, setApiKey] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)

  useEffect(() => {
    if (open) {
      window.electronAPI.getSetting('apiKey').then((val) => {
        if (val === '***set***') {
          setApiKey('sk-*****(已配置)')
        } else {
          setApiKey('')
        }
      })
      setTestResult(null)
    }
  }, [open])

  const handleSave = async (): Promise<void> => {
    if (apiKey && !apiKey.startsWith('sk-****')) {
      await window.electronAPI.setSetting('apiKey', apiKey)
      setApiKey('sk-*****(已配置)')
    }
    onClose()
  }

  const handleTest = async (): Promise<void> => {
    if (apiKey && !apiKey.startsWith('sk-****')) {
      await window.electronAPI.setSetting('apiKey', apiKey)
    }
    setTesting(true)
    setTestResult(null)
    const result = await window.electronAPI.testApi()
    setTestResult(result)
    setTesting(false)
  }

  if (!open) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">设置</h2>
        <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 text-xs">
          关闭
        </button>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs text-zinc-400">DeepSeek API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => {
            setApiKey(e.target.value)
            setTestResult(null)
          }}
          placeholder="sk-..."
          className="w-full bg-zinc-900 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={handleTest} disabled={testing}>
          {testing ? '测试中...' : '测试连通'}
        </Button>
        <Button size="sm" onClick={handleSave}>
          保存
        </Button>
      </div>

      {testResult && (
        <p className={`text-xs ${testResult.ok ? 'text-green-400' : 'text-red-400'}`}>
          {testResult.ok ? '连接成功' : testResult.error}
        </p>
      )}
    </div>
  )
}
