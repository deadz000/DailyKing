import { getApiKey, getModel } from './store'
import { getTodaySummary, getActivitiesForDateRange } from './database'
import { buildSystemPrompt, buildUserPrompt, buildPeriodSystemPrompt, buildPeriodUserPrompt } from './prompts'
import { isBlacklisted } from './blacklist'

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'

export interface StreamCallbacks {
  onChunk: (delta: string) => void
  onEnd: (fullContent: string) => void
  onError: (error: string) => void
}

async function streamDeepSeek(
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  callbacks: StreamCallbacks
): Promise<void> {
  const apiKey = getApiKey()
  if (!apiKey) {
    callbacks.onError('请先在设置中配置 DeepSeek API Key')
    return
  }

  const model = getModel()

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        temperature: 0.7,
        max_tokens: maxTokens,
      }),
    })

    if (!response.ok) {
      const status = response.status
      if (status === 401) {
        callbacks.onError('API Key 无效，请检查设置')
      } else if (status === 402) {
        callbacks.onError('账户余额不足，请充值')
      } else if (status === 429) {
        callbacks.onError('请求过于频繁，请稍后重试')
      } else {
        callbacks.onError(`API 错误 (${status}): ${response.statusText}`)
      }
      return
    }

    if (!response.body) {
      callbacks.onError('无法读取响应流')
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue
        const data = trimmed.slice(6)
        if (data === '[DONE]') continue

        try {
          const parsed = JSON.parse(data)
          const delta = parsed.choices?.[0]?.delta?.content || ''
          if (delta) {
            fullContent += delta
            callbacks.onChunk(delta)
          }
        } catch {
          // Skip malformed JSON lines
        }
      }
    }

    callbacks.onEnd(fullContent)
  } catch (err) {
    const message = err instanceof Error ? err.message : '未知网络错误'
    callbacks.onError(`网络错误: ${message}`)
  }
}

export async function generateReport(
  ventText: string,
  style: string,
  callbacks: StreamCallbacks
): Promise<void> {
  const rawActivities = getTodaySummary()
  const activities = rawActivities.filter((a) => !isBlacklisted(a.app_name))
  const systemPrompt = buildSystemPrompt(style)
  const userPrompt = buildUserPrompt(ventText, activities)

  await streamDeepSeek(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    1000,
    callbacks
  )
}

export async function generatePeriodReport(
  ventText: string,
  style: string,
  startDate: string,
  endDate: string,
  callbacks: StreamCallbacks
): Promise<void> {
  const rawActivities = getActivitiesForDateRange(startDate, endDate)
  const activities = rawActivities.filter((a) => !isBlacklisted(a.app_name))
  const systemPrompt = buildPeriodSystemPrompt(style)
  const userPrompt = buildPeriodUserPrompt(ventText, activities, startDate, endDate)

  await streamDeepSeek(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    2500,
    callbacks
  )
}
