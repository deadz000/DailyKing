import { ReactNode } from 'react'

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  const regex = /\*\*(.+?)\*\*/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    parts.push(<strong key={match.index} className="font-semibold text-zinc-100">{match[1]}</strong>)
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? parts : [text]
}

function renderBlock(text: string): ReactNode[] {
  const lines = text.split('\n')
  const elements: ReactNode[] = []
  let listItems: ReactNode[] = []
  let key = 0

  const flushList = (): void => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={key++} className="space-y-0.5 ml-1 my-1">
          {listItems}
        </ul>
      )
      listItems = []
    }
  }

  for (const line of lines) {
    const trimmed = line.trim()

    if (trimmed.startsWith('### ')) {
      flushList()
      elements.push(
        <h3 key={key++} className="text-xs font-medium text-zinc-400 mt-2 mb-1">
          {renderInline(trimmed.slice(4))}
        </h3>
      )
    } else if (trimmed.startsWith('## ')) {
      flushList()
      elements.push(
        <h2 key={key++} className="text-sm font-semibold text-zinc-200 mt-3 mb-1.5">
          {renderInline(trimmed.slice(3))}
        </h2>
      )
    } else if (trimmed.startsWith('# ')) {
      flushList()
      elements.push(
        <h1 key={key++} className="text-base font-bold text-zinc-100 mt-3 mb-2">
          {renderInline(trimmed.slice(2))}
        </h1>
      )
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      listItems.push(
        <li key={key++} className="flex gap-1.5 text-sm text-zinc-300 leading-relaxed">
          <span className="text-zinc-500 shrink-0">•</span>
          <span>{renderInline(trimmed.slice(2))}</span>
        </li>
      )
    } else if (trimmed === '') {
      flushList()
    } else {
      flushList()
      elements.push(
        <p key={key++} className="text-sm text-zinc-300 leading-relaxed my-0.5">
          {renderInline(trimmed)}
        </p>
      )
    }
  }

  flushList()
  return elements
}

interface MarkdownProps {
  content: string
}

export function Markdown({ content }: MarkdownProps) {
  return <div className="markdown-content">{renderBlock(content)}</div>
}
