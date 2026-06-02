import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface OnBoardingProps {
  onComplete: () => void
}

export function OnBoarding({ onComplete }: OnBoardingProps) {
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
        <p className="text-2xl">🐴</p>
        <h2 className="text-sm font-semibold text-zinc-200">欢迎使用牛马日报王</h2>
        <p className="text-xs text-zinc-500 leading-relaxed">
          配置你的 DeepSeek API Key 开始使用
        </p>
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
        <p className="text-xs text-zinc-600">
          前往 <span className="text-zinc-400">platform.deepseek.com</span> 获取
        </p>
      </div>

      {testResult && (
        <p className={`text-xs ${testResult.ok ? 'text-green-400' : 'text-red-400'}`}>
          {testResult.ok ? '连接成功' : testResult.error}
        </p>
      )}

      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={onComplete}
          className="flex-1"
        >
          稍后配置
        </Button>
        <Button
          size="sm"
          onClick={handleSaveAndContinue}
          disabled={testing || !apiKey.trim()}
          className="flex-1"
        >
          {testing ? '测试中...' : '保存并继续'}
        </Button>
      </div>

      <div className="border-t border-zinc-800 pt-3">
        <p className="text-xs text-zinc-600 text-center leading-relaxed">
          所有数据仅存储在你的本地，API Key 加密保存，<br/>
          不会上传至任何第三方服务器。
        </p>
      </div>
    </div>
  )
}
