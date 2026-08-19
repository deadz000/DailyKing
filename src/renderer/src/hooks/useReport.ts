import { useState, useEffect, useCallback, useRef } from 'react'

export type ReportStatus = 'idle' | 'generating' | 'done' | 'error'

interface GenerateOptions {
  type?: 'daily' | 'period'
  startDate?: string
  endDate?: string
}

export function useReport(): {
  status: ReportStatus
  content: string
  error: string
  generate: (ventText: string, style: string, options?: GenerateOptions) => Promise<void>
  cancel: () => void
  reset: () => void
} {
  const [status, setStatus] = useState<ReportStatus>('idle')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const cleanupRef = useRef<Array<() => void>>([])
  // 当前请求 ID：主进程推送均携带 requestId，只处理匹配的推送，防止串台
  const currentIdRef = useRef<number | null>(null)

  const generate = useCallback(async (ventText: string, style: string, options?: GenerateOptions) => {
    // Clean up old listeners first to prevent duplicate chunk accumulation
    cleanupRef.current.forEach((fn) => fn())
    currentIdRef.current = null

    setStatus('generating')
    setContent('')
    setError('')

    const cleanupChunk = window.electronAPI.onReportStreamChunk((requestId, delta) => {
      if (currentIdRef.current !== null && requestId === currentIdRef.current) {
        setContent((prev) => prev + delta)
      }
    })

    const cleanupEnd = window.electronAPI.onReportStreamEnd((requestId) => {
      if (currentIdRef.current !== null && requestId === currentIdRef.current) {
        setStatus('done')
      }
    })

    const cleanupError = window.electronAPI.onReportStreamError((requestId, err) => {
      if (currentIdRef.current !== null && requestId === currentIdRef.current) {
        setError(err)
        setStatus('error')
      }
    })

    cleanupRef.current = [cleanupChunk, cleanupEnd, cleanupError]

    try {
      let id: number
      if (options?.type === 'period' && options.startDate && options.endDate) {
        id = await window.electronAPI.generatePeriodReport(ventText, style, options.startDate, options.endDate)
      } else {
        id = await window.electronAPI.generateReport(ventText, style)
      }
      currentIdRef.current = id
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
      setStatus('error')
    }
  }, [])

  const cancel = useCallback(() => {
    // 先置空请求 ID，忽略取消后可能残留的推送，再通知主进程中止
    currentIdRef.current = null
    void window.electronAPI.cancelReport()
    setStatus('idle')
    setContent('')
    setError('')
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

  return { status, content, error, generate, cancel, reset }
}
