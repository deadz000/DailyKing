import { useState, useEffect } from 'react'
import { Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      role="switch"
      aria-checked={on}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        on ? 'bg-primary' : 'bg-muted',
      )}
    >
      <span
        className={cn(
          'inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
          on ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </button>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      <div className="divide-y divide-border">{children}</div>
    </section>
  )
}

function Row({
  label,
  desc,
  children,
}: {
  label: string
  desc?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm">{label}</p>
        {desc && (
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{desc}</p>
        )}
      </div>
      {children}
    </div>
  )
}

export function SettingsView() {
  const [apiKey, setApiKey] = useState('')
  const [apiKeyChanged, setApiKeyChanged] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)
  const [autoStart, setAutoStart] = useState(false)
  const [blacklist, setBlacklist] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [workDayStartHour, setWorkDayStartHour] = useState(8)

  useEffect(() => {
    window.electronAPI.getSetting('apiKey').then((val) => {
      if (val === '***set***') {
        setApiKey('sk-*****(已配置)')
      } else {
        setApiKey('')
      }
    })
    window.electronAPI.getAutoStart().then(setAutoStart)
    window.electronAPI.getSetting('customBlacklist').then((val) => {
      setBlacklist(Array.isArray(val) ? val : [])
    })
    window.electronAPI.getSetting('workDayStartHour').then((val) => {
      setWorkDayStartHour(typeof val === 'number' ? val : 8)
    })
  }, [])

  const handleSave = async (): Promise<void> => {
    if (apiKey && !apiKey.startsWith('sk-****')) {
      await window.electronAPI.setSetting('apiKey', apiKey)
      setApiKey('sk-*****(已配置)')
    }
    setApiKeyChanged(false)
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

  const addBlacklistItem = async (): Promise<void> => {
    const v = draft.trim()
    if (v && !blacklist.includes(v)) {
      const next = [...blacklist, v]
      setBlacklist(next)
      await window.electronAPI.setSetting('customBlacklist', next)
    }
    setDraft('')
  }

  const removeBlacklistItem = async (item: string): Promise<void> => {
    const next = blacklist.filter((x) => x !== item)
    setBlacklist(next)
    await window.electronAPI.setSetting('customBlacklist', next)
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold tracking-tight">设置</h1>

      {/* AI Model */}
      <Group title="AI 模型">
        <div className="px-4 py-3">
          <label className="text-sm">DeepSeek API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value)
              setApiKeyChanged(true)
              setTestResult(null)
            }}
            placeholder="sk-..."
            className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
          <div className="mt-2.5 flex gap-2">
            <button
              onClick={handleTest}
              disabled={testing}
              className="rounded-lg border border-border px-3 py-1.5 text-xs transition-colors hover:bg-accent disabled:opacity-50"
            >
              {testing ? '测试中...' : '测试连通'}
            </button>
            <button
              onClick={handleSave}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90',
                apiKeyChanged ? 'bg-primary' : 'bg-primary/50',
              )}
            >
              保存{apiKeyChanged && ' ·'}
            </button>
          </div>
          {apiKeyChanged && (
            <p className="mt-2 text-[11px] text-yellow-400">⚠ 有未保存的更改</p>
          )}
          {testResult && (
            <p className={cn('mt-2 text-[11px]', testResult.ok ? 'text-green-400' : 'text-red-400')}>
              {testResult.ok ? '连接成功' : testResult.error}
            </p>
          )}
        </div>
      </Group>

      {/* Collection Rules */}
      <Group title="采集规则">
        <Row label="工作日起始时间" desc="该时间前的活动归入前一天工作日">
          <select
            value={workDayStartHour}
            onChange={async (e) => {
              const hour = Number(e.target.value)
              setWorkDayStartHour(hour)
              await window.electronAPI.setSetting('workDayStartHour', hour)
            }}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm focus:border-primary/50 focus:outline-none"
          >
            {Array.from({ length: 13 }, (_, i) => i).map((h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        </Row>
        <div className="px-4 py-3">
          <p className="text-sm">黑名单</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            匹配方式为模糊匹配（包含即过滤），在「今日」页可查看进程名
          </p>
          {blacklist.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {blacklist.map((item) => (
                <span
                  key={item}
                  className="flex items-center gap-1 rounded-md border border-border bg-elevated px-2 py-1 text-xs"
                >
                  {item}
                  <button
                    onClick={() => removeBlacklistItem(item)}
                    aria-label={`移除 ${item}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="mt-2.5 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addBlacklistItem()}
              placeholder="输入进程名，如 Code"
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground/70 focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
            <button
              onClick={addBlacklistItem}
              disabled={!draft.trim()}
              className="flex items-center gap-1 rounded-lg border border-border px-3 text-xs transition-colors hover:bg-accent disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              添加
            </button>
          </div>
        </div>
      </Group>

      {/* System */}
      <Group title="系统">
        <Row label="开机自启" desc="登录系统时自动启动牛马日报王">
          <Toggle
            on={autoStart}
            onToggle={async () => {
              const next = !autoStart
              await window.electronAPI.setAutoStart(next)
              setAutoStart(next)
            }}
          />
        </Row>
        <Row label="重置关闭提示" desc="下次关闭窗口时重新询问">
          <button
            onClick={async () => {
              await window.electronAPI.setSetting('closeAction', 'ask')
            }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs transition-colors hover:bg-accent"
          >
            重置
          </button>
        </Row>
      </Group>
    </div>
  )
}
