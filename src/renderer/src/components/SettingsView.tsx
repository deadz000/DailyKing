import { useState, useEffect } from 'react'
import { Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }): React.JSX.Element {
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

function Group({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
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
}): React.JSX.Element {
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

export function SettingsView(): React.JSX.Element {
  const [apiKey, setApiKey] = useState('')
  const [apiKeyChanged, setApiKeyChanged] = useState(false)
  const [apiBaseUrl, setApiBaseUrl] = useState('https://api.deepseek.com')
  const [apiProtocol, setApiProtocol] = useState<'openai' | 'anthropic'>('openai')
  const [model, setModel] = useState('deepseek-chat')
  const [models, setModels] = useState<string[]>([])
  const [fetchingModels, setFetchingModels] = useState(false)
  const [modelsError, setModelsError] = useState('')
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
    window.electronAPI.getSetting('apiBaseUrl').then((val) => {
      if (typeof val === 'string' && val) setApiBaseUrl(val)
    })
    window.electronAPI.getSetting('apiProtocol').then((val) => {
      if (val === 'anthropic' || val === 'openai') setApiProtocol(val)
    })
    window.electronAPI.getSetting('model').then((val) => {
      if (typeof val === 'string' && val) setModel(val)
    })
    window.electronAPI.getAutoStart().then(setAutoStart)
    window.electronAPI.getSetting('customBlacklist').then((val) => {
      setBlacklist(Array.isArray(val) ? val : [])
    })
    window.electronAPI.getSetting('workDayStartHour').then((val) => {
      setWorkDayStartHour(typeof val === 'number' ? val : 8)
    })
  }, [])

  const persistConnection = async (): Promise<void> => {
    await window.electronAPI.setSetting('apiBaseUrl', apiBaseUrl)
    await window.electronAPI.setSetting('apiProtocol', apiProtocol)
    await window.electronAPI.setSetting('model', model)
    if (apiKey && !apiKey.startsWith('sk-****')) {
      await window.electronAPI.setSetting('apiKey', apiKey)
      setApiKey('sk-*****(已配置)')
    }
  }

  const handleSave = async (): Promise<void> => {
    await persistConnection()
    setApiKeyChanged(false)
  }

  const handleTest = async (): Promise<void> => {
    await persistConnection()
    setTesting(true)
    setTestResult(null)
    const result = await window.electronAPI.testApi()
    setTestResult(result)
    setTesting(false)
  }

  const handleFetchModels = async (): Promise<void> => {
    await persistConnection()
    setFetchingModels(true)
    setModelsError('')
    const result = await window.electronAPI.fetchModels()
    setFetchingModels(false)
    if (result.ok && result.models) {
      setModels(result.models)
    } else {
      setModels([])
      setModelsError(result.error || '获取模型失败')
    }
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
          <label className="text-sm">API 地址</label>
          <input
            type="text"
            value={apiBaseUrl}
            onChange={(e) => {
              setApiBaseUrl(e.target.value)
              setApiKeyChanged(true)
              setTestResult(null)
            }}
            placeholder="https://api.deepseek.com"
            className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            填服务商的 Base URL（如 https://api.deepseek.com 或 https://openrouter.ai/api/v1）；
            已含完整接口路径时自动识别、不重复拼接
          </p>

          <label className="mt-3 block text-sm">协议</label>
          <div className="mt-2 flex items-center gap-1 rounded-lg bg-elevated p-1">
            {(
              [
                { id: 'openai' as const, label: 'OpenAI 兼容', hint: '/chat/completions' },
                { id: 'anthropic' as const, label: 'Anthropic', hint: '/v1/messages' },
              ]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setApiProtocol(p.id)
                  setApiKeyChanged(true)
                  setTestResult(null)
                  setModels([])
                }}
                title={p.hint}
                className={cn(
                  'flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                  apiProtocol === p.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label className="mt-3 block text-sm">API Key</label>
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

          <label className="mt-3 block text-sm">模型</label>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={model}
              onChange={(e) => {
                setModel(e.target.value)
                setApiKeyChanged(true)
                setTestResult(null)
              }}
              placeholder="deepseek-chat"
              className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
            />
            <button
              onClick={handleFetchModels}
              disabled={fetchingModels}
              title="从 API 拉取可用模型列表；接口不支持时可手动输入"
              className="shrink-0 rounded-lg border border-border px-3 text-xs transition-colors hover:bg-accent disabled:opacity-50"
            >
              {fetchingModels ? '获取中...' : '获取可用模型'}
            </button>
          </div>

          {models.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {models.map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setModel(m)
                    setApiKeyChanged(true)
                    setTestResult(null)
                  }}
                  title="点击选用该模型"
                  className={cn(
                    'rounded-md border px-2 py-1 text-xs transition-colors',
                    model === m
                      ? 'border-primary/50 bg-primary/15 text-primary'
                      : 'border-border bg-elevated text-muted-foreground hover:text-foreground',
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
          {modelsError && (
            <p className="mt-2 text-[11px] text-red-400">{modelsError}</p>
          )}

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
        <div className="px-4 py-3">
          <p className="text-sm">工作日起始时间</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            该时间前的活动归入前一天工作日
          </p>
          <div className="mt-2.5 grid grid-cols-7 gap-1">
            {Array.from({ length: 13 }, (_, i) => i).map((h) => (
              <button
                key={h}
                type="button"
                onClick={async () => {
                  setWorkDayStartHour(h)
                  await window.electronAPI.setSetting('workDayStartHour', h)
                }}
                className={cn(
                  'rounded-md py-1.5 text-xs font-medium tabular-nums transition-colors',
                  workDayStartHour === h
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-elevated text-muted-foreground hover:text-foreground',
                )}
              >
                {String(h).padStart(2, '0')}:00
              </button>
            ))}
          </div>
        </div>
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
