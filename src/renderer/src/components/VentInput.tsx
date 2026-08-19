import { useState } from 'react'

interface VentInputProps {
  onSubmit: (text: string) => void
  disabled?: boolean
  buttonLabel?: string
}

export function VentInput({ onSubmit, disabled, buttonLabel = '生成日报' }: VentInputProps): React.JSX.Element {
  const [text, setText] = useState('')

  const handleSubmit = (): void => {
    onSubmit(text.trim())
  }

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="想吐槽点什么？（可选，不填也能生成）"
        className="w-full h-24 bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none focus:ring-1 focus:ring-zinc-500 disabled:opacity-50"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">Ctrl+Enter 生成（吐槽可选）</span>
        <button
          onClick={handleSubmit}
          disabled={disabled}
          className="px-4 py-1.5 text-xs rounded-md bg-zinc-700 text-zinc-100 hover:bg-zinc-600 transition-colors disabled:opacity-50"
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  )
}
