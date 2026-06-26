import { useState, useEffect } from 'react'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

export function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const [apiKey, setApiKey] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)
  const [autoStart, setAutoStart] = useState(false)
  const [blacklist, setBlacklist] = useState<string[]>([])
  const [newBlacklistEntry, setNewBlacklistEntry] = useState('')
  const [workDayStartHour, setWorkDayStartHour] = useState(8)
  const [apiKeyChanged, setApiKeyChanged] = useState(false)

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
      window.electronAPI.getAutoStart().then(setAutoStart)
      window.electronAPI.getSetting('customBlacklist').then((val) => {
        setBlacklist(Array.isArray(val) ? val : [])
      })
      window.electronAPI.getSetting('workDayStartHour').then((val) => {
        setWorkDayStartHour(typeof val === 'number' ? val : 8)
      })
    }
  }, [open])

  const handleSave = async (): Promise<void> => {
    if (apiKey && !apiKey.startsWith('sk-****')) {
      await window.electronAPI.setSetting('apiKey', apiKey)
      setApiKey('sk-*****(已配置)')
    }
    setApiKeyChanged(false)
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

  const handleAddBlacklist = async (): Promise<void> => {
    const entry = newBlacklistEntry.trim()
    if (!entry) return
    const next = [...blacklist, entry]
    setBlacklist(next)
    setNewBlacklistEntry('')
    await window.electronAPI.setSetting('customBlacklist', next)
  }

  const handleRemoveBlacklist = async (idx: number): Promise<void> => {
    const next = blacklist.filter((_, i) => i !== idx)
    setBlacklist(next)
    await window.electronAPI.setSetting('customBlacklist', next)
  }

  if (!open) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">设置</h2>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-200 text-xs">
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
            setApiKeyChanged(true)
            setTestResult(null)
          }}
          placeholder="sk-..."
          className="w-full bg-zinc-900 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        />
      </div>

      <div className="flex items-center justify-between py-1.5">
        <span className="text-xs text-zinc-400">开机自启</span>
        <button
          onClick={async () => {
            const next = !autoStart
            await window.electronAPI.setAutoStart(next)
            setAutoStart(next)
          }}
          className={`relative w-9 h-5 rounded-full transition-colors ${
            autoStart ? 'bg-green-600' : 'bg-zinc-700'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
              autoStart ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between py-1.5">
        <div>
          <span className="text-xs text-zinc-400">工作日起始时间</span>
          <p className="text-[10px] text-zinc-500 mt-0.5">
            该时间前的活动归入前一天工作日
          </p>
        </div>
        <select
          value={workDayStartHour}
          onChange={async (e) => {
            const hour = Number(e.target.value)
            setWorkDayStartHour(hour)
            await window.electronAPI.setSetting('workDayStartHour', hour)
          }}
          className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        >
          {Array.from({ length: 13 }, (_, i) => i).map((h) => (
            <option key={h} value={h}>
              {String(h).padStart(2, '0')}:00
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-zinc-800 pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-400">黑名单</span>
        </div>
        {blacklist.length > 0 && (
          <>
            <details className="group [&_summary::-webkit-details-marker]:hidden">
              <summary className="text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer transition-colors list-none flex items-center gap-1">
                <span className="group-open:hidden">▶</span>
                <span className="hidden group-open:inline">▼</span>
                已配置 {blacklist.length} 个过滤项
              </summary>
              <div className="mt-1.5 space-y-1 max-h-28 overflow-y-auto">
                {blacklist.map((entry, idx) => (
                  <div key={idx} className="flex items-center justify-between px-2 py-1 bg-zinc-900 rounded">
                    <span className="text-xs text-zinc-300 truncate">{entry}</span>
                    <button
                      onClick={() => handleRemoveBlacklist(idx)}
                      className="text-zinc-500 hover:text-red-400 transition-colors ml-2 shrink-0"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </details>
          </>
        )}
        <div className="flex gap-1.5">
          <input
            value={newBlacklistEntry}
            onChange={(e) => setNewBlacklistEntry(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleAddBlacklist() }}
            placeholder="输入进程名，如 Code"
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
          />
          <button
            onClick={handleAddBlacklist}
            disabled={!newBlacklistEntry.trim()}
            className="px-2.5 py-1 text-xs rounded border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors disabled:opacity-50"
          >
            添加
          </button>
        </div>
        <p className="text-[10px] text-zinc-500 leading-relaxed">
          💡 在上方「今日轨迹」展开可以看到进程名，匹配方式为模糊匹配（包含即过滤）
        </p>
      </div>

      <div className="flex gap-2 items-center">
        <button
          onClick={handleTest}
          disabled={testing}
          className="px-3 py-1.5 text-xs rounded-md border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100 transition-colors disabled:opacity-50"
        >
          {testing ? '测试中...' : '测试连通'}
        </button>
        <button
          onClick={handleSave}
          className={`px-4 py-1.5 text-xs rounded-md transition-colors ${
            apiKeyChanged
              ? 'bg-blue-600 text-white hover:bg-blue-500'
              : 'bg-zinc-700 text-zinc-100 hover:bg-zinc-600'
          }`}
        >
          保存{apiKeyChanged && ' ·'}
        </button>
      </div>

      {apiKeyChanged && (
        <p className="text-xs text-yellow-400">⚠ 有未保存的更改</p>
      )}

      {testResult && (
        <p className={`text-xs ${testResult.ok ? 'text-green-400' : 'text-red-400'}`}>
          {testResult.ok ? '连接成功' : testResult.error}
        </p>
      )}

      <div className="border-t border-zinc-800 pt-3 mt-2">
        <button
          onClick={async () => {
            await window.electronAPI.setSetting('closeAction', 'ask')
          }}
          className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          重置关闭提示（下次关闭时重新询问）
        </button>
      </div>
    </div>
  )
}
