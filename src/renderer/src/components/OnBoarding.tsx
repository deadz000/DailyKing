import { useState } from 'react'

interface OnBoardingProps {
  onComplete: () => void
}

export function OnBoarding({ onComplete }: OnBoardingProps): React.JSX.Element {
  const [apiKey, setApiKey] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null)

  const handleSaveAndContinue = async (): Promise<void> => {
    if (!apiKey.trim()) {
      onComplete()
      return
    }

    setTesting(true)
    setTestResult(null)
    await window.electronAPI.setSetting('apiKey', apiKey)
    const result = await window.electronAPI.testApi()
    setTestResult(result)
    setTesting(false)

    if (result.ok) {
      onComplete()
    }
  }

  return (
    <div className="space-y-4 py-2">
      <div className="text-center space-y-1">
        <span className="grid h-10 w-10 mx-auto place-items-center rounded-xl bg-primary/15 text-2xl">
          🐴
        </span>
        <h2 className="text-sm font-semibold">欢迎使用牛马日报王</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          配置你的 DeepSeek API Key 开始使用
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">DeepSeek API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => {
            setApiKey(e.target.value)
            setTestResult(null)
          }}
          placeholder="sk-..."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
        />
        <p className="text-xs text-muted-foreground">
          前往 <span className="text-primary">platform.deepseek.com</span> 获取
        </p>
      </div>

      {testResult && (
        <p className={`text-xs ${testResult.ok ? 'text-green-400' : 'text-red-400'}`}>
          {testResult.ok ? '连接成功' : testResult.error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          onClick={onComplete}
          className="flex-1 rounded-lg border border-border py-2 text-sm transition-colors hover:bg-accent"
        >
          稍后配置
        </button>
        <button
          onClick={handleSaveAndContinue}
          disabled={testing || !apiKey.trim()}
          className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {testing ? '测试中...' : '保存并继续'}
        </button>
      </div>

      <div className="border-t border-border pt-3">
        <p className="text-xs text-muted-foreground text-center leading-relaxed">
          所有数据仅存储在你的本地，API Key 加密保存，<br/>
          不会上传至任何第三方服务器。
        </p>
      </div>
    </div>
  )
}
