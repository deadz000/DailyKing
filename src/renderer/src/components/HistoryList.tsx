import { useState, useEffect } from 'react'
import { Markdown } from './Markdown'

interface HistoryReport {
  id: number
  date: string
  vent_text: string
  style: string
  content: string
  created_at: string
  report_type: 'daily' | 'period'
  start_date: string | null
  end_date: string | null
}

const STYLE_LABELS: Record<string, string> = {
  alibaba: '大厂阿里味',
  foreign: '务实外企风',
  intern: '卑微实习生',
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  const month = d.getMonth() + 1
  const day = d.getDate()
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  const weekday = weekdays[d.getDay()]
  return `${month}月${day}日 周${weekday}`
}

export function HistoryList() {
  const [reports, setReports] = useState<HistoryReport[]>([])
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    window.electronAPI.getReportHistory().then((data) => {
      setReports(data)
      setLoading(false)
    })
  }, [])

  const handleCopy = async (content: string): Promise<void> => {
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

  if (loading) return null
  if (reports.length === 0) return null

  return (
    <div className="mt-4 border-t border-zinc-800 pt-3">
      <h3 className="text-xs text-zinc-500 mb-2">历史报告</h3>
      <div className="space-y-1">
        {reports.map((report) => (
          <div key={report.id}>
            <button
              onClick={() => setExpandedId(expandedId === report.id ? null : report.id)}
              className="flex items-center justify-between w-full px-3 py-2 bg-zinc-900 rounded hover:bg-zinc-800/70 transition-colors text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-zinc-500 shrink-0">
                  {expandedId === report.id ? '▼' : '▶'}
                </span>
                <span className="text-sm text-zinc-300 truncate">
                  {report.report_type === 'period' && report.start_date && report.end_date
                    ? `${report.start_date} ~ ${report.end_date}`
                    : formatDate(report.date)
                  }
                </span>
                {report.report_type === 'period' && (
                  <span className="text-[10px] px-1 py-0.5 bg-blue-900/50 text-blue-300 rounded shrink-0">
                    阶段
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-500 shrink-0 ml-2">
                {STYLE_LABELS[report.style] || report.style}
              </span>
            </button>

            {expandedId === report.id && (
              <div className="mt-1 px-3 py-2.5 bg-zinc-900/50 rounded">
                <div className="mb-2">
                  <p className="text-xs text-zinc-500 mb-1">吐槽原文：</p>
                  <p className="text-xs text-zinc-400 italic">{report.vent_text}</p>
                </div>
                <Markdown content={report.content} />
                <button
                  onClick={() => handleCopy(report.content)}
                  className="mt-2 text-xs text-zinc-500 hover:text-zinc-300 transition-colors px-1.5 py-0.5 rounded hover:bg-zinc-800"
                >
                  {copied ? '✓ 已复制' : '复制全文'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
