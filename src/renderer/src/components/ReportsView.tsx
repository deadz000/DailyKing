import { useState, useEffect, useCallback } from 'react'
import { ArrowLeft, ChevronRight, Check, Copy, FileText, Trash2 } from 'lucide-react'
import { Markdown } from './Markdown'
import { cn } from '@/lib/utils'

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

type Granularity = 'daily' | 'period'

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

function ReportCard({ report, onDelete }: { report: HistoryReport; onDelete?: () => void }): React.JSX.Element {
  const [copied, setCopied] = useState(false)
  const [confirming, setConfirming] = useState(false)

  // 2.5s 后自动退出删除确认态
  useEffect(() => {
    if (!confirming) return
    const t = setTimeout(() => setConfirming(false), 2500)
    return () => clearTimeout(t)
  }, [confirming])

  const handleDelete = async (): Promise<void> => {
    if (!confirming) {
      setConfirming(true)
      return
    }
    await window.electronAPI.deleteReport(report.id)
    onDelete?.()
  }

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(report.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const dateLabel =
    report.report_type === 'period' && report.start_date && report.end_date
      ? `${report.start_date} ~ ${report.end_date} 阶段报告`
      : `${formatDate(report.date)} 日报`

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset]">
      <header className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary">
          <FileText className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{dateLabel}</h2>
          <p className="text-[11px] text-muted-foreground">
            {STYLE_LABELS[report.style] || report.style} 风格
          </p>
        </div>
        <button
          onClick={handleDelete}
          title={confirming ? '再次点击确认删除' : '删除该报告'}
          className={cn(
            'flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors',
            confirming
              ? 'border-destructive/50 bg-destructive/10 text-destructive'
              : 'border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive',
          )}
        >
          {confirming ? '确认删除？' : <Trash2 className="h-3.5 w-3.5" />}
        </button>
        <button
          onClick={copy}
          className="flex h-7 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-primary" />
              已复制
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              复制
            </>
          )}
        </button>
      </header>

      {report.vent_text && (
        <div className="border-b border-border px-4 py-3">
          <p className="text-[11px] text-muted-foreground mb-1">吐槽原文</p>
          <p className="text-xs text-foreground/70 italic">{report.vent_text}</p>
        </div>
      )}

      <div className="px-4 py-4">
        <Markdown content={report.content} />
      </div>
    </article>
  )
}

export function ReportsView(): React.JSX.Element {
  const [granularity, setGranularity] = useState<Granularity>('daily')
  const [reports, setReports] = useState<HistoryReport[]>([])
  const [loading, setLoading] = useState(true)
  const [opened, setOpened] = useState<HistoryReport | null>(null)

  const refresh = useCallback(() => {
    window.electronAPI.getReportHistory().then(setReports)
  }, [])

  useEffect(() => {
    let cancelled = false
    window.electronAPI.getReportHistory().then((data) => {
      if (!cancelled) {
        setReports(data)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (opened) {
    return (
      <div className="space-y-3">
        <button
          onClick={() => setOpened(null)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回报告列表
        </button>
        <ReportCard
          report={opened}
          onDelete={() => {
            setOpened(null)
            refresh()
          }}
        />
      </div>
    )
  }

  const list = reports.filter((r) => r.report_type === granularity)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold tracking-tight">报告</h1>
        <div className="flex items-center gap-1 rounded-lg bg-elevated p-1">
          {(
            [
              { id: 'daily', label: '日报' },
              { id: 'period', label: '阶段' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              onClick={() => setGranularity(g.id)}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium transition-colors',
                granularity === g.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => setOpened(r)}
                className="group flex w-full items-start gap-3 rounded-xl border border-border bg-card/50 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-card"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {r.report_type === 'period' && r.start_date && r.end_date
                        ? `${r.start_date} ~ ${r.end_date}`
                        : formatDate(r.date)}
                    </span>
                    {r.report_type === 'period' && (
                      <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                        阶段
                      </span>
                    )}
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {STYLE_LABELS[r.style] || r.style}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {r.content.slice(0, 100)}...
                  </p>
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </button>
            </li>
          ))}
          {list.length === 0 && (
            <li className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              还没有{granularity === 'daily' ? '日报' : '阶段报告'}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
