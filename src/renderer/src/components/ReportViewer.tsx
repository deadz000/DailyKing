import { useState } from 'react'
import { Markdown } from './Markdown'

interface ReportViewerProps {
  content: string
  isGenerating: boolean
}

function splitSections(content: string): string[] {
  const parts = content.split(/(?=^## )/m)
  return parts.filter((s) => s.trim().length > 0)
}

export function ReportViewer({ content, isGenerating }: ReportViewerProps) {
  const [copied, setCopied] = useState(false)

  if (!content && !isGenerating) return null

  const handleCopy = async (): Promise<void> => {
    if (!content) return
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = content
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const sections = content ? splitSections(content) : []

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-zinc-400">生成日报</span>
        <div className="flex items-center gap-2">
          {isGenerating && (
            <span className="text-xs text-zinc-500 animate-pulse">生成中...</span>
          )}
          {content && !isGenerating && (
            <button
              onClick={handleCopy}
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors px-1.5 py-0.5 rounded hover:bg-zinc-800"
            >
              {copied ? '✓ 已复制' : '复制全文'}
            </button>
          )}
        </div>
      </div>

      {sections.length > 0 ? (
        <div className="space-y-2">
          {sections.map((section, idx) => (
            <div key={idx} className="bg-zinc-900 rounded-md px-3 py-2.5">
              <Markdown content={section} />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-zinc-900 rounded-md p-3">
          <div className="text-sm text-zinc-300 leading-relaxed">
            {content}
            {isGenerating && (
              <span className="inline-block w-1 h-4 bg-zinc-400 animate-pulse ml-0.5 align-middle" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
