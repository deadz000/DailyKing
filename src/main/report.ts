import { getApiKey, getModel, getApiBaseUrl, getApiProtocol } from './store'
import { getTodaySummary, getActivitiesForDateRange } from './database'
import { buildSystemPrompt, buildUserPrompt, buildPeriodSystemPrompt, buildPeriodUserPrompt } from './prompts'
import { isBlacklisted } from './blacklist'

export interface StreamCallbacks {
  onChunk: (delta: string) => void
  onEnd: (fullContent: string) => void
  onError: (error: string) => void
}

/** 请求超时保护：120s 无响应则中止 */
const REQUEST_TIMEOUT_MS = 120_000

let activeController: AbortController | null = null

/** 取消当前进行中的 AI 生成请求（幂等，无请求时静默） */
export function cancelActiveReport(): void {
  activeController?.abort()
  activeController = null
}

const CHAT_SUFFIX = { openai: '/chat/completions', anthropic: '/v1/messages' } as const
const MODELS_SUFFIX = { openai: '/models', anthropic: '/v1/models' } as const
const KNOWN_ENDPOINT_SUFFIXES = ['/chat/completions', '/v1/messages', '/models', '/v1/models']

function stripBase(base: string): string {
  return base.trim().replace(/\/+$/, '')
}

/**
 * 智能解析接口地址（参考社区通用做法）：
 * - 用户填的 base 已含完整接口路径（/chat/completions、/v1/messages、/models 等）时直接使用，避免重复拼接
 * - 否则按所选协议拼接对应后缀
 */
export function resolveEndpoint(kind: 'chat' | 'models', protocol: 'openai' | 'anthropic'): string {
  const base = stripBase(getApiBaseUrl())
  if (KNOWN_ENDPOINT_SUFFIXES.some((s) => base.endsWith(s))) {
    if (kind === 'chat') return base
    // models 请求：把 chat 接口路径替换为模型列表路径
    return base.replace(/\/chat\/completions$/, '/models').replace(/\/v1\/messages$/, '/v1/models')
  }
  const suffix = kind === 'chat' ? CHAT_SUFFIX[protocol] : MODELS_SUFFIX[protocol]
  return `${base}${suffix}`
}

/** 按协议拼接对话接口地址（保留旧签名，内部走智能解析） */
export function buildChatUrl(protocol: 'openai' | 'anthropic'): string {
  return resolveEndpoint('chat', protocol)
}

/** 读取服务端错误响应体中的可读信息（可能是 JSON 或 HTML），供错误提示使用 */
export async function readErrorDetail(response: Response): Promise<string> {
  try {
    const text = await response.text()
    if (!text) return ''
    try {
      const data = JSON.parse(text) as { error?: unknown; message?: unknown }
      const errorValue = data?.error
      let msg: unknown
      if (errorValue && typeof errorValue === 'object') {
        msg = (errorValue as Record<string, unknown>).message ?? errorValue
      } else {
        msg = errorValue ?? data?.message
      }
      if (typeof msg === 'string') return msg
      return JSON.stringify(data).slice(0, 300)
    } catch {
      return text.slice(0, 300)
    }
  } catch {
    return ''
  }
}

async function streamDeepSeek(
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  callbacks: StreamCallbacks
): Promise<void> {
  const apiKey = getApiKey()
  if (!apiKey) {
    callbacks.onError('请先在设置中配置 API Key')
    return
  }

  const model = getModel()
  const protocol = getApiProtocol()
  const controller = new AbortController()
  activeController = controller

  let timedOut = false
  const timeout = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  try {
    let response: Response
    if (protocol === 'anthropic') {
      const system = messages.find((m) => m.role === 'system')?.content ?? ''
      const chatMessages = messages.filter((m) => m.role !== 'system')
      response = await fetch(buildChatUrl('anthropic'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          stream: true,
          system,
          messages: chatMessages,
        }),
        signal: controller.signal,
      })
    } else {
      response = await fetch(buildChatUrl('openai'), {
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
        signal: controller.signal,
      })
    }

    if (!response.ok) {
      const status = response.status
      const detail = await readErrorDetail(response)
      const suffix = detail ? `：${detail}` : ''
      if (status === 401) {
        callbacks.onError('API Key 无效，请检查设置')
      } else if (status === 402) {
        callbacks.onError('账户余额不足，请充值')
      } else if (status === 429) {
        callbacks.onError('请求过于频繁，请稍后重试')
      } else if (status === 404) {
        callbacks.onError(`接口路径不存在 (404)${suffix}，请检查 API 地址与所选协议是否匹配`)
      } else {
        callbacks.onError(`API 错误 (${status})${suffix || `: ${response.statusText}`}`)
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
          let delta = ''
          if (protocol === 'anthropic') {
            // Anthropic SSE：content_block_delta 事件携带 text_delta
            if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
              delta = parsed.delta.text || ''
            }
          } else {
            delta = parsed.choices?.[0]?.delta?.content || ''
          }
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
    if (err instanceof Error && err.name === 'AbortError') {
      // 主动取消时静默；超时中止时明确提示
      if (timedOut) {
        callbacks.onError('请求超时，请稍后重试')
      }
      return
    }
    const message = err instanceof Error ? err.message : '未知网络错误'
    callbacks.onError(`网络错误: ${message}`)
  } finally {
    clearTimeout(timeout)
    if (activeController === controller) {
      activeController = null
    }
  }
}

/**
 * 获取可用模型列表：
 * - OpenAI 兼容协议：GET {base}/models（Bearer 鉴权）
 * - Anthropic 协议：GET {base}/v1/models（x-api-key 鉴权）
 * 接口不可用或返回非 JSON 时给出友好提示，允许用户手动输入模型名
 */
export async function fetchAvailableModels(): Promise<
  { ok: true; models: string[] } | { ok: false; error: string }
> {
  const apiKey = getApiKey()
  if (!apiKey) return { ok: false, error: '请先配置 API Key' }

  const protocol = getApiProtocol()
  const url = resolveEndpoint('models', protocol)
  try {
    const response = await fetch(url, {
      headers:
        protocol === 'anthropic'
          ? { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }
          : { Authorization: `Bearer ${apiKey}` },
    })
    if (!response.ok) {
      const detail = await readErrorDetail(response)
      if (response.status === 401) return { ok: false, error: 'API Key 无效' }
      if (response.status === 404) {
        return { ok: false, error: '模型列表接口不可用 (404)，可手动输入模型名' }
      }
      return { ok: false, error: `API 错误 (${response.status})${detail ? `：${detail}` : ''}` }
    }
    // 先读文本再解析，避免非 JSON 响应（如 HTML 错误页）抛 "Unexpected token" 类错误
    const text = await response.text()
    let data: { data?: Array<{ id?: string }> }
    try {
      data = JSON.parse(text) as { data?: Array<{ id?: string }> }
    } catch {
      return { ok: false, error: '接口返回了非 JSON 内容，可能不支持模型列表，可手动输入模型名' }
    }
    const models = (data.data ?? []).map((m) => m.id).filter((x): x is string => Boolean(x))
    if (models.length === 0) {
      return { ok: false, error: '接口未返回可用模型，可手动输入模型名' }
    }
    return { ok: true, models }
  } catch (err) {
    return { ok: false, error: `网络错误: ${err instanceof Error ? err.message : '未知'}` }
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
