import { ActivitySummary } from './database'

const BASE_SYSTEM_PROMPT = `你是一名资深职场写手，擅长将程序员的日常工作用专业的职场术语进行包装。
用户会提供：
1. 今日工作轨迹（应用名 + 窗口标题 + 使用时长，已过滤黑名单敏感条目）
2. 用户的真实感受/吐槽

请输出一份工作日报，严格按照以下格式：

## 【核心进展】
（3-5条，每条以"·"开头）

## 【协同配合】
（2-3条，描述跨团队协作或沟通）

## 【明日规划】
（2-3条，展望明日工作重点）

注意：
- 过滤掉所有娱乐、社交类应用的使用记录
- 将技术工作用专业术语包装，但不要过于浮夸
- 字数控制在 200-300 字`

const STYLE_SUFFIXES: Record<string, string> = {
  alibaba: `行文风格参考阿里巴巴内部文化：多用「对齐」「拉通」「闭环」「赋能」「沉淀」等词汇，语气自信果断，突出方法论。`,
  foreign: `行文风格参考外资企业汇报：逻辑清晰，数据导向，多用英文缩写（如 MVP、OKR、ROI），语气专业克制。`,
  intern: `行文风格参考实习生日报：语气谦逊诚恳，强调「在老师的指导下」「收获颇丰」「还需加强学习」，适当表达感恩。`,
}

export type ReportStyle = 'alibaba' | 'foreign' | 'intern'

function formatActivities(activities: ActivitySummary[]): string {
  if (activities.length === 0) return '（今日暂无自动采集的工作轨迹）'
  return activities
    .map((a) => {
      const hours = Math.floor(a.total_duration_sec / 3600)
      const minutes = Math.floor((a.total_duration_sec % 3600) / 60)
      const duration = hours > 0 ? `${hours}h${minutes}m` : `${minutes}m`
      const titles = a.window_titles.slice(0, 5).join(' | ')
      return `- ${a.app_name} (${duration}): ${titles}`
    })
    .join('\n')
}

export function buildSystemPrompt(style: string): string {
  const suffix = STYLE_SUFFIXES[style] || STYLE_SUFFIXES.alibaba
  return `${BASE_SYSTEM_PROMPT}\n\n${suffix}`
}

export function buildUserPrompt(ventText: string, activities: ActivitySummary[]): string {
  const ventPart = ventText.trim() ? `\n【我的吐槽/感受】\n${ventText}` : ''
  return `【今日工作轨迹】
${formatActivities(activities)}${ventPart}`
}
