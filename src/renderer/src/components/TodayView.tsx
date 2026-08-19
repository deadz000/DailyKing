import { useState } from 'react'
import { Loader2, Sparkles, Check, Copy, RotateCcw } from 'lucide-react'
import { useReport } from '@/hooks/useReport'
import { ActivityPanel } from './ActivityPanel'
import { DateRangePicker } from './DateRangePicker'
import { Markdown } from './Markdown'
import { cn } from '@/lib/utils'

const STYLES = [
  { id: 'alibaba', label: '大厂阿里味', hint: '对齐颗粒度、赋能、闭环' },
  { id: 'foreign', label: '务实外企风', hint: '简洁、结果导向、专业' },
  { id: 'intern', label: '卑微实习生', hint: '谦逊、努力、求指导' },
]

function getTodayLabel(): string {
  const now = new Date()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const month = now.getMonth() + 1
  const day = now.getDate()
  const weekday = weekdays[now.getDay()]
  return `${month}月${day}日 ${weekday}`
}

function toDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function TodayView(): React.JSX.Element {
  const [style, setStyle] = useState('alibaba')
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)
  const [reportType, setReportType] = useState<'daily' | 'period'>('daily')
  const [periodStartDate, setPeriodStartDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 6)
    return toDateStr(d)
  })
  const [periodEndDate, setPeriodEndDate] = useState(() => toDateStr(new Date()))
  const { status, content, error, generate, cancel, reset } = useReport()

  const isGenerating = status === 'generating'
  const isPeriod = reportType === 'period'

  const handleGenerate = (): void => {
    if (isPeriod) {
      generate(note.trim(), style, {
        type: 'period',
        startDate: periodStartDate,
        endDate: periodEndDate,
      })
    } else {
      generate(note.trim(), style)
    }
  }

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      if (!isGenerating) handleGenerate()
    }
  }

  const handleCopy = async (): Promise<void> => {
    if (!content) return
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const reportTitle = isPeriod
    ? `${periodStartDate} ~ ${periodEndDate} 阶段报告`
    : `${getTodayLabel()} 日报`

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-muted-foreground">
          {isPeriod ? '阶段报告' : '今天'}
        </p>
        <h1 className="text-lg font-semibold tracking-tight">
          {isPeriod ? `${periodStartDate} ~ ${periodEndDate}` : getTodayLabel()}
        </h1>
      </div>

      {/* Report type toggle */}
      <div className="flex items-center gap-1 rounded-lg bg-elevated p-1">
        <button
          onClick={() => setReportType('daily')}
          disabled={isGenerating}
          className={cn(
            'flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
            !isPeriod
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          日报
        </button>
        <button
          onClick={() => setReportType('period')}
          disabled={isGenerating}
          className={cn(
            'flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
            isPeriod
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          阶段报告
        </button>
      </div>

      {/* Date range picker (period mode only) */}
      {isPeriod && !content && !isGenerating && (
        <DateRangePicker
          startDate={periodStartDate}
          endDate={periodEndDate}
          onChange={(s, e) => {
            setPeriodStartDate(s)
            setPeriodEndDate(e)
          }}
          disabled={isGenerating}
        />
      )}

      {/* Generate Panel */}
      {!content && !isGenerating && (
        <section className="rounded-2xl border border-border bg-card p-3.5">
          {/* Style picker */}
          <div className="mb-3 flex items-center gap-1.5 rounded-lg bg-elevated p-1">
            {STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => setStyle(s.id)}
                title={s.hint}
                disabled={isGenerating}
                className={cn(
                  'flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                  style === s.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Textarea */}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={handleKey}
            rows={2}
            disabled={isGenerating}
            placeholder="想吐槽点什么？（可选，不填也能生成）"
            className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
          />

          {/* Footer */}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              <kbd className="rounded border border-border bg-elevated px-1 py-0.5 font-mono text-[10px]">
                Ctrl+Enter
              </kbd>{' '}
              生成 · 吐槽可选
            </span>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {isPeriod ? '生成阶段报告' : '生成日报'}
            </button>
          </div>
        </section>
      )}

      {/* Loading skeleton */}
      {isGenerating && (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 animate-pulse rounded-lg bg-muted" />
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2 text-xs text-primary">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              正在替你拼凑漂亮话…
            </div>
            <button
              onClick={cancel}
              className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Report output */}
      {content && !isGenerating && (
        <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset]">
          <header className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold">{reportTitle}</h2>
              <p className="text-[11px] text-muted-foreground">
                {STYLES.find(s => s.id === style)?.label} 风格
              </p>
            </div>
            <button
              onClick={handleCopy}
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

          <div className="px-4 py-4">
            <Markdown content={content} />
          </div>

          <div className="border-t border-border px-4 py-3">
            <button
              onClick={reset}
              className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重新生成 / 换个风格
            </button>
          </div>
        </article>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3">
          <p className="text-sm text-destructive">{error}</p>
          <button
            onClick={reset}
            className="mt-1 text-xs text-destructive underline hover:no-underline"
          >
            重试
          </button>
        </div>
      )}

      {/* Activity Track */}
      <ActivityPanel
        startDate={isPeriod ? periodStartDate : undefined}
        endDate={isPeriod ? periodEndDate : undefined}
      />
    </div>
  )
}
