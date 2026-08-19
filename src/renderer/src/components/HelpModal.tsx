import { useState } from 'react'
import { ScanSearch, ShieldBan, Sparkles, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HelpModalProps {
  onClose: () => void
}

const STEPS = [
  {
    icon: ScanSearch,
    title: '自动采集工作轨迹',
    desc: '程序在后台每 15 秒记录你正在使用的窗口，自动过滤微信、QQ 等非工作应用。',
  },
  {
    icon: Sparkles,
    title: '一键生成有态度的日报',
    desc: '选个风格、想吐槽就吐槽，Ctrl+Enter 即可把轨迹变成漂亮的日报与阶段报告。',
  },
  {
    icon: ShieldBan,
    title: '黑名单随心配置',
    desc: '在设置中添加自定义进程名，过滤不想出现在日报中的应用。',
  },
]

export function HelpModal({ onClose }: HelpModalProps): React.JSX.Element {
  const [step, setStep] = useState(0)
  const isLast = step === STEPS.length - 1
  const { icon: Icon, title, desc } = STEPS[step]

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/70 p-5 backdrop-blur-sm">
      <div className="w-full max-w-[340px] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="text-sm font-semibold">使用指南</span>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-7 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Icon className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="mx-auto mt-2 max-w-[260px] text-sm leading-relaxed text-muted-foreground">
            {desc}
          </p>

          <div className="mt-5 flex items-center justify-center gap-1.5">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  i === step ? 'w-5 bg-primary' : 'w-1.5 bg-muted',
                )}
              />
            ))}
          </div>
        </div>

        <div className="flex gap-2 border-t border-border px-4 py-3">
          {step > 0 && (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="flex-1 rounded-lg border border-border py-2 text-sm transition-colors hover:bg-accent"
            >
              上一步
            </button>
          )}
          <button
            onClick={() => (isLast ? onClose() : setStep((s) => s + 1))}
            className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {isLast ? '开始使用' : '下一步'}
          </button>
        </div>
      </div>
    </div>
  )
}
