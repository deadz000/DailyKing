interface StylePickerProps {
  value: string
  onChange: (style: string) => void
  disabled?: boolean
}

const STYLES = [
  { key: 'alibaba', label: '大厂阿里味' },
  { key: 'foreign', label: '务实外企风' },
  { key: 'intern', label: '卑微实习生' },
]

export function StylePicker({ value, onChange, disabled }: StylePickerProps) {
  return (
    <div className="flex gap-1 bg-zinc-900 rounded-md p-0.5">
      {STYLES.map((s) => (
        <button
          key={s.key}
          onClick={() => onChange(s.key)}
          disabled={disabled}
          className={`flex-1 px-2 py-1.5 text-xs rounded transition-colors disabled:opacity-50 ${
            value === s.key
              ? 'bg-zinc-700 text-zinc-100'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}
