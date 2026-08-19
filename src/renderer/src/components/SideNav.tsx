import { CalendarDays, FileText, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ViewId = 'today' | 'reports' | 'settings'

const ITEMS: { id: ViewId; label: string; icon: typeof CalendarDays }[] = [
  { id: 'today', label: '今日', icon: CalendarDays },
  { id: 'reports', label: '报告', icon: FileText },
  { id: 'settings', label: '设置', icon: Settings },
]

interface SideNavProps {
  active: ViewId
  onChange: (v: ViewId) => void
}

export function SideNav({ active, onChange }: SideNavProps): React.JSX.Element {
  return (
    <nav className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-background py-3">
      {ITEMS.map(({ id, label, icon: Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            aria-label={label}
            aria-current={isActive}
            className="group relative flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-lg transition-colors"
          >
            <span
              className={cn(
                'absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-primary transition-all',
                isActive ? 'opacity-100' : 'opacity-0',
              )}
            />
            <Icon
              className={cn(
                'h-[18px] w-[18px] transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground group-hover:text-foreground',
              )}
            />
            <span
              className={cn(
                'text-[10px] leading-none transition-colors',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground group-hover:text-foreground',
              )}
            >
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
