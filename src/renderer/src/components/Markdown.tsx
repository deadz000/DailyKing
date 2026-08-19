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
    parts.push(<strong key={match.index} className="font-semibold text-foreground">{match[1]}</strong>)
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
        <ul key={key++} className="space-y-1.5 ml-1 my-2">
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
        <h3 key={key++} className="text-xs font-medium text-muted-foreground mt-3 mb-1.5">
          {renderInline(trimmed.slice(4))}
        </h3>
      )
    } else if (trimmed.startsWith('## ')) {
      flushList()
      elements.push(
        <h2 key={key++} className="mt-4 mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary first:mt-0">
          <span className="h-1 w-1 rounded-full bg-primary" />
          {renderInline(trimmed.slice(3))}
        </h2>
      )
    } else if (trimmed.startsWith('# ')) {
      flushList()
      elements.push(
        <h1 key={key++} className="text-base font-bold mt-4 mb-2 first:mt-0">
          {renderInline(trimmed.slice(2))}
        </h1>
      )
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('· ') || trimmed.startsWith('• ')) {
      listItems.push(
        <li key={key++} className="flex gap-2 text-sm leading-relaxed text-foreground/85">
          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
          <span>{renderInline(trimmed.slice(2))}</span>
        </li>
      )
    } else if (trimmed === '') {
      flushList()
    } else {
      flushList()
      elements.push(
        <p key={key++} className="text-sm leading-relaxed text-foreground/90 my-1">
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

export function Markdown({ content }: MarkdownProps): React.JSX.Element {
  return <div className="markdown-content">{renderBlock(content)}</div>
}
