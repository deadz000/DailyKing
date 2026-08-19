interface DateRangePickerProps {
  startDate: string
  endDate: string
  onChange: (start: string, end: string) => void
  disabled?: boolean
}

function getMonday(d: Date): Date {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return date
}

function toStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function DateRangePicker({ startDate, endDate, onChange, disabled }: DateRangePickerProps): React.JSX.Element {
  const today = toStr(new Date())

  const presets = [
    {
      label: '本周',
      onClick: () => {
        const mon = getMonday(new Date())
        onChange(toStr(mon), today)
      },
    },
    {
      label: '上周',
      onClick: () => {
        const thisMon = getMonday(new Date())
        const lastMon = new Date(thisMon)
        lastMon.setDate(lastMon.getDate() - 7)
        const lastSun = new Date(thisMon)
        lastSun.setDate(lastSun.getDate() - 1)
        onChange(toStr(lastMon), toStr(lastSun))
      },
    },
    {
      label: '本月',
      onClick: () => {
        const now = new Date()
        const first = new Date(now.getFullYear(), now.getMonth(), 1)
        onChange(toStr(first), today)
      },
    },
    {
      label: '最近7天',
      onClick: () => {
        const d = new Date()
        d.setDate(d.getDate() - 6)
        onChange(toStr(d), today)
      },
    },
  ]

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={startDate}
          max={today}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value, endDate)}
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:opacity-50"
        />
        <span className="text-xs text-muted-foreground">至</span>
        <input
          type="date"
          value={endDate}
          max={today}
          disabled={disabled}
          onChange={(e) => onChange(startDate, e.target.value)}
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:opacity-50"
        />
      </div>
      <div className="flex gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={p.onClick}
            disabled={disabled}
            className="rounded-lg border border-border px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  )
}
