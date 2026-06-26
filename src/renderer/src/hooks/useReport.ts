import { useState, useEffect, useCallback, useRef } from 'react'

export type ReportStatus = 'idle' | 'generating' | 'done' | 'error'

interface GenerateOptions {
  type?: 'daily' | 'period'
  startDate?: string
  endDate?: string
}

export function useReport() {
  const [status, setStatus] = useState<ReportStatus>('idle')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const cleanupRef = useRef<Array<() => void>>([])

  const generate = useCallback(async (ventText: string, style: string, options?: GenerateOptions) => {
    // Clean up old listeners first to prevent duplicate chunk accumulation
    cleanupRef.current.forEach((fn) => fn())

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
      if (options?.type === 'period' && options.startDate && options.endDate) {
        await window.electronAPI.generatePeriodReport(ventText, style, options.startDate, options.endDate)
      } else {
        await window.electronAPI.generateReport(ventText, style)
      }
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
