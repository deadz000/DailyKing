interface ReportViewerProps {
  content: string
  isGenerating: boolean
}

export function ReportViewer({ content, isGenerating }: ReportViewerProps) {
  if (!content && !isGenerating) return null

  return (
    <div className="bg-zinc-900 rounded-md p-3 mt-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-zinc-400">生成日报</span>
        {isGenerating && (
          <span className="text-xs text-zinc-500 animate-pulse">生成中...</span>
        )}
      </div>
      <div className="text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
        {content}
        {isGenerating && <span className="inline-block w-1 h-4 bg-zinc-400 animate-pulse ml-0.5" />}
      </div>
    </div>
  )
}
