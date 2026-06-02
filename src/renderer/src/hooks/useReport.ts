import { useState, useEffect, useCallback, useRef } from 'react'

export type ReportStatus = 'idle' | 'generating' | 'done' | 'error'

export function useReport() {
  const [status, setStatus] = useState<ReportStatus>('idle')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const cleanupRef = useRef<Array<() => void>>([])

  const generate = useCallback(async (ventText: string, style: string) => {
    setStatus('generating')
    setContent('')
    setError('')

    const cleanupChunk = window.electronAPI.onReportStreamChunk((delta) => {
      setContent((prev) => prev + delta)
    })

    const cleanupEnd = window.electronAPI.onReportStreamEnd((_fullContent) => {
      setStatus('done')
    })

    const cleanupError = window.electronAPI.onReportStreamError((err) => {
      setError(err)
      setStatus('error')
    })

    cleanupRef.current = [cleanupChunk, cleanupEnd, cleanupError]

    try {
      await window.electronAPI.generateReport(ventText, style)
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    return () => {
      cleanupRef.current.forEach((fn) => fn())
    }
  }, [])

  const reset = useCallback(() => {
    setStatus('idle')
    setContent('')
    setError('')
  }, [])

  return { status, content, error, generate, reset }
}
